const { Op, fn, col, literal } = require("sequelize");
const { Asset, Ticket, WorkOrder } = require("../../models");
const asyncHandler = require("../../utils/async-handler");

const buildReportWhere = (query = {}) => {
  const where = {};
  const createdAt = {};
  if (query.from) createdAt[Op.gte] = new Date(`${query.from}T00:00:00`);
  if (query.to) createdAt[Op.lte] = new Date(`${query.to}T23:59:59`);
  if (Object.keys(createdAt).length) where.createdAt = createdAt;
  if (query.assetId) where.assetId = query.assetId;
  if (query.technicianId) where.technicianId = query.technicianId;
  return where;
};

const getOperationalSummary = asyncHandler(async (req, res) => {
  const workOrderWhere = buildReportWhere(req.query);
  const [assetCount, openTickets, workOrders] = await Promise.all([
    Asset.count(),
    Ticket.count({ where: { status: { [Op.in]: ["OPEN", "ASSIGNED", "IN_PROGRESS"] } } }),
    WorkOrder.findAll({ where: workOrderWhere }),
  ]);

  const totalDowntimeMinutes = workOrders.reduce(
    (sum, item) => sum + Number(item.downtimeMinutes || 0),
    0
  );
  const totalRepairCost = workOrders.reduce((sum, item) => sum + Number(item.totalCost || 0), 0);
  const completedCmOrders = workOrders.filter(
    (item) => item.type === "CM" && ["COMPLETED", "VERIFIED", "CLOSED"].includes(item.status)
  );

  const cmDowntimeMinutes = completedCmOrders.reduce((sum, item) => sum + Number(item.downtimeMinutes || 0), 0);
  const mttr = completedCmOrders.length > 0 ? cmDowntimeMinutes / completedCmOrders.length : 0;
  const failureEvents = completedCmOrders.length;
  const totalRuntimeHours = (await Asset.sum("runHours")) || 0;
  const mtbf = failureEvents > 0 ? totalRuntimeHours / failureEvents : 0;

  res.json({
    assetCount,
    openTickets,
    totalDowntimeMinutes,
    totalRepairCost,
    mttrMinutes: Number(mttr.toFixed(2)),
    mtbfHours: Number(mtbf.toFixed(2)),
  });
});

const getTechnicianPerformance = asyncHandler(async (req, res) => {
  const technicianId = req.params.id;
  const now = new Date();
  const monthsAgo = req.query.months ? parseInt(req.query.months) : 6;
  const startDate = new Date(now.getFullYear(), now.getMonth() - monthsAgo + 1, 1);

  // Get all work orders assigned to this technician
  const workOrders = await WorkOrder.findAll({
    where: {
      technicianId,
      createdAt: { [Op.gte]: startDate }
    },
    include: [
      { model: Asset, as: "asset", attributes: ["id", "name", "assetCode"] },
      { model: Ticket, as: "ticket", attributes: ["id", "ticketCode", "title", "requesterId"] },
    ],
    order: [["createdAt", "DESC"]]
  });

  // Get tickets where this technician was assigned
  const tickets = await Ticket.findAll({
    where: {
      assignedTechnicianId: technicianId,
      createdAt: { [Op.gte]: startDate }
    },
    include: [
      { model: Asset, as: "asset", attributes: ["id", "name", "assetCode"] },
      { model: WorkOrder, as: "workOrder", attributes: ["id", "status", "completedAt"] }
    ],
    order: [["createdAt", "DESC"]]
  });

  // Calculate completion time for completed work orders
  const completedWorkOrders = workOrders.filter(wo => wo.status === "COMPLETED" || wo.status === "CLOSED");
  const completionTimes = completedWorkOrders.map(wo => {
    if (wo.completedAt && wo.startedAt) {
      return (new Date(wo.completedAt) - new Date(wo.startedAt)) / (1000 * 60); // minutes
    }
    if (wo.completedAt) {
      return (new Date(wo.completedAt) - new Date(wo.createdAt)) / (1000 * 60);
    }
    return null;
  }).filter(t => t !== null);

  const avgCompletionTime = completionTimes.length > 0 
    ? completionTimes.reduce((a, b) => a + b, 0) / completionTimes.length 
    : 0;

  // Calculate on-time rate (assuming 48 hours = 2880 minutes as SLA)
  const slaMinutes = req.query.slaMinutes ? Number(req.query.slaMinutes) : 2880;
  const onTimeCount = completionTimes.filter(t => t <= slaMinutes).length;
  const onTimeRate = completionTimes.length > 0 ? (onTimeCount / completionTimes.length) * 100 : 0;

  // Count rework (work orders with status CLOSED but had logs indicating issues)
  // For simplicity, we'll count work orders that were reopened or had multiple status changes
  const reworkCount = 0; // Would need work order logs to calculate accurately

  // Monthly performance data
  const monthlyPerformance = [];
  for (let i = monthsAgo - 1; i >= 0; i--) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
    const monthName = `Tháng ${monthDate.getMonth() + 1}`;

    const monthWOs = workOrders.filter(wo => {
      const woDate = new Date(wo.createdAt);
      return woDate >= monthDate && woDate <= monthEnd;
    });

    const monthCompleted = monthWOs.filter(wo => wo.status === "COMPLETED" || wo.status === "CLOSED");
    const monthCompletionTimes = monthCompleted.map(wo => {
      if (wo.completedAt && wo.startedAt) {
        return (new Date(wo.completedAt) - new Date(wo.startedAt)) / (1000 * 60);
      }
      if (wo.completedAt) {
        return (new Date(wo.completedAt) - new Date(wo.createdAt)) / (1000 * 60);
      }
      return null;
    }).filter(t => t !== null);

    const monthAvgTime = monthCompletionTimes.length > 0 
      ? monthCompletionTimes.reduce((a, b) => a + b, 0) / monthCompletionTimes.length 
      : 0;

    const monthOnTime = monthCompletionTimes.filter(t => t <= slaMinutes).length;
    const monthOnTimeRate = monthCompletionTimes.length > 0 ? (monthOnTime / monthCompletionTimes.length) * 100 : 0;

    monthlyPerformance.push({
      month: monthName,
      completedCount: monthCompleted.length,
      avgCompletionTime: Math.round(monthAvgTime),
      onTimeRate: Math.round(monthOnTimeRate),
      totalWorkOrders: monthWOs.length
    });
  }

  // Work orders by type
  const woByType = {
    PM: workOrders.filter(wo => wo.type === "PM").length,
    CM: workOrders.filter(wo => wo.type === "CM").length
  };

  // Work orders by status
  const woByStatus = {
    OPEN: workOrders.filter(wo => wo.status === "OPEN").length,
    IN_PROGRESS: workOrders.filter(wo => wo.status === "IN_PROGRESS").length,
    COMPLETED: workOrders.filter(wo => wo.status === "COMPLETED").length,
    CLOSED: workOrders.filter(wo => wo.status === "CLOSED").length,
    CANCELLED: workOrders.filter(wo => wo.status === "CANCELLED").length
  };

  // Recent work orders for display
  const recentWorkOrders = workOrders.slice(0, 10).map(wo => ({
    id: wo.id,
    workOrderCode: wo.workOrderCode,
    title: wo.title,
    type: wo.type,
    status: wo.status,
    createdAt: wo.createdAt,
    completedAt: wo.completedAt,
    assetName: wo.asset?.name || wo.asset?.assetCode,
    downtimeMinutes: wo.downtimeMinutes
  }));

  res.json({
    summary: {
      totalWorkOrders: workOrders.length,
      completedWorkOrders: completedWorkOrders.length,
      avgCompletionTime: Math.round(avgCompletionTime),
      onTimeRate: Math.round(onTimeRate),
      reworkCount,
      pendingWorkOrders: workOrders.filter(wo => wo.status === "OPEN" || wo.status === "IN_PROGRESS").length
    },
    monthlyPerformance,
    woByType,
    woByStatus,
    recentWorkOrders,
    completionTimes: completionTimes.slice(0, 20) // Last 20 completion times for detailed analysis
  });
});

const getDashboardMetrics = asyncHandler(async (req, res) => {
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const workOrderWhere = {
    createdAt: { [Op.gte]: sixMonthsAgo },
    ...buildReportWhere(req.query),
  };
  if (!workOrderWhere.createdAt) workOrderWhere.createdAt = { [Op.gte]: sixMonthsAgo };

  // Get all work orders with asset info
  const workOrders = await WorkOrder.findAll({
    include: [{ model: Asset, as: "asset", attributes: ["id", "name", "assetCode"] }],
    where: workOrderWhere,
    order: [["createdAt", "ASC"]]
  });

  // Work orders by status
  const statusCounts = {
    OPEN: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    CLOSED: 0,
    CANCELLED: 0
  };
  workOrders.forEach(wo => {
    if (statusCounts[wo.status] !== undefined) {
      statusCounts[wo.status]++;
    }
  });

  // Monthly trends (last 6 months)
  const monthlyData = [];
  for (let i = 5; i >= 0; i--) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
    const monthName = `Tháng ${monthDate.getMonth() + 1}`;

    const monthOrders = workOrders.filter(wo => {
      const woDate = new Date(wo.createdAt);
      return woDate >= monthDate && woDate <= monthEnd;
    });

    const monthCost = monthOrders.reduce((sum, wo) => sum + Number(wo.totalCost || 0), 0);
    const monthDowntime = monthOrders.reduce((sum, wo) => sum + Number(wo.downtimeMinutes || 0), 0);
    const monthCompleted = monthOrders.filter(wo => wo.status === "COMPLETED" || wo.status === "CLOSED").length;
    const monthCmOrders = monthOrders.filter(wo => wo.type === "CM");
    
    // Calculate MTTR for CM orders completed this month
    const completedCm = monthCmOrders.filter(wo => wo.completedAt);
    const monthMttr = completedCm.length > 0 
      ? (completedCm.reduce((sum, wo) => sum + Number(wo.downtimeMinutes || 0), 0) / completedCm.length)
      : 0;

    monthlyData.push({
      month: monthName,
      workOrderCount: monthOrders.length,
      cost: monthCost,
      downtime: monthDowntime,
      completedCount: monthCompleted,
      mttr: Number(monthMttr.toFixed(2))
    });
  }

  // Top failing assets (by number of CM work orders)
  const assetFailureCounts = {};
  workOrders.forEach(wo => {
    if (wo.type === "CM" && wo.assetId) {
      if (!assetFailureCounts[wo.assetId]) {
        assetFailureCounts[wo.assetId] = {
          assetId: wo.assetId,
          assetName: wo.asset?.name || wo.asset?.assetCode || "Unknown",
          assetCode: wo.asset?.assetCode || "N/A",
          count: 0,
          totalDowntime: 0,
          totalCost: 0
        };
      }
      assetFailureCounts[wo.assetId].count++;
      assetFailureCounts[wo.assetId].totalDowntime += Number(wo.downtimeMinutes || 0);
      assetFailureCounts[wo.assetId].totalCost += Number(wo.totalCost || 0);
    }
  });

  const topFailingAssets = Object.values(assetFailureCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Calculate overall MTBF and MTTR
  const totalDowntimeMinutes = workOrders.reduce(
    (sum, wo) => sum + Number(wo.downtimeMinutes || 0), 0
  );
  const completedCmOrders = workOrders.filter(wo => wo.type === "CM" && ["COMPLETED", "VERIFIED", "CLOSED"].includes(wo.status));
  const cmDowntimeMinutes = completedCmOrders.reduce((sum, wo) => sum + Number(wo.downtimeMinutes || 0), 0);
  const mttr = completedCmOrders.length > 0 ? cmDowntimeMinutes / completedCmOrders.length : 0;
  const totalRuntimeHours = (await Asset.sum("runHours")) || 0;
  const mtbf = completedCmOrders.length > 0 ? totalRuntimeHours / completedCmOrders.length : 0;

  // Downtime trend by month
  const downtimeTrend = monthlyData.map(d => ({
    month: d.month,
    downtime: d.downtime
  }));

  // Cost trend by month
  const costTrend = monthlyData.map(d => ({
    month: d.month,
    cost: d.cost
  }));

  res.json({
    kpi: {
      totalWorkOrders: workOrders.length,
      completedWorkOrders: workOrders.filter(wo => wo.status === "COMPLETED" || wo.status === "CLOSED").length,
      totalDowntime: totalDowntimeMinutes,
      totalCost: workOrders.reduce((sum, wo) => sum + Number(wo.totalCost || 0), 0),
      mttr: Number(mttr.toFixed(2)),
      mtbf: Number(mtbf.toFixed(2))
    },
    workOrdersByStatus: statusCounts,
    downtimeTrend,
    costTrend,
    topFailingAssets,
    monthlyData
  });
});

module.exports = {
  getOperationalSummary,
  getDashboardMetrics,
  getTechnicianPerformance,
};
