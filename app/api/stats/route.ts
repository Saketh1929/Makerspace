import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireAuthentication } from "@/lib/auth/api-auth";

function parseCount(value: unknown) {
  return parseInt(String(value ?? "0"), 10) || 0;
}

function parseTrend(value: unknown) {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function GET() {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;

  try {
    const reqStats = await query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE status = 'pending') as pending,
          COUNT(*) FILTER (WHERE status = 'approved') as approved,
          COUNT(*) FILTER (WHERE status = 'rejected') as rejected
        FROM requests
      `);

    const projStats = await query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE status = 'active') as active
        FROM projects
      `);

    const evtStats = await query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE status IN ('scheduled', 'in-progress')) as upcoming
        FROM events
      `);

    const regStats = await query("SELECT COUNT(*) as count FROM event_registrations");

    const maintStats = await query(`
        SELECT 
          COUNT(*) FILTER (WHERE status != 'completed' AND (priority = 'critical' OR priority = 'high')) as due,
          COUNT(*) FILTER (WHERE status = 'in-progress') as in_progress,
          COUNT(*) FILTER (WHERE status = 'scheduled') as scheduled
        FROM maintenance_tasks
      `);

    const procStats = await query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE status NOT IN ('inventory-updated', 'cancelled')) as pending
        FROM procurement_orders
      `);

    const invStats = await query(`
        SELECT 
          COUNT(*) FILTER (WHERE status != 'archived') as total,
          COUNT(*) FILTER (WHERE status = 'available' AND status != 'archived') as available,
          COUNT(*) FILTER (WHERE status = 'in-use' AND status != 'archived') as in_use,
          COUNT(*) FILTER (WHERE status = 'maintenance' AND status != 'archived') as maintenance,
          COUNT(*) FILTER (WHERE status = 'damaged' AND status != 'archived') as damaged
        FROM inventory_items
      `);

    const assignmentStats = await query(`
        SELECT COUNT(*) FILTER (WHERE status != 'returned') as active
        FROM resource_assignments
      `);

    const returnStats = await query(`
        SELECT
          COUNT(*) FILTER (WHERE status = 'pending') as pending,
          COUNT(*) FILTER (
            WHERE status = 'approved'
              AND approved_at >= DATE_TRUNC('month', CURRENT_DATE)
          ) as returned_this_month
        FROM resource_returns
      `);

    const trendStats = await query(`
        WITH periods AS (
          SELECT
            DATE_TRUNC('month', CURRENT_DATE) AS current_start,
            DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month' AS previous_start
        ),
        counts AS (
          SELECT
            (
              SELECT COUNT(*)
              FROM inventory_items, periods
              WHERE status != 'archived'
                AND created_at >= periods.current_start
            ) AS total_assets_current,
            (
              SELECT COUNT(*)
              FROM inventory_items, periods
              WHERE status != 'archived'
                AND created_at >= periods.previous_start
                AND created_at < periods.current_start
            ) AS total_assets_previous,
            (
              SELECT COUNT(*)
              FROM requests, periods
              WHERE status = 'pending'
                AND created_date >= periods.current_start
            ) AS pending_requests_current,
            (
              SELECT COUNT(*)
              FROM requests, periods
              WHERE status = 'pending'
                AND created_date >= periods.previous_start
                AND created_date < periods.current_start
            ) AS pending_requests_previous,
            (
              SELECT COUNT(*)
              FROM projects, periods
              WHERE status = 'active'
                AND start_date ~ '^\\d{4}-\\d{2}-\\d{2}'
                AND start_date::timestamp >= periods.current_start
            ) AS active_projects_current,
            (
              SELECT COUNT(*)
              FROM projects, periods
              WHERE status = 'active'
                AND start_date ~ '^\\d{4}-\\d{2}-\\d{2}'
                AND start_date::timestamp >= periods.previous_start
                AND start_date::timestamp < periods.current_start
            ) AS active_projects_previous,
            (
              SELECT COUNT(*)
              FROM events, periods
              WHERE status IN ('scheduled', 'in-progress')
                AND start_date ~ '^\\d{4}-\\d{2}-\\d{2}'
                AND start_date::timestamp >= periods.current_start
            ) AS upcoming_events_current,
            (
              SELECT COUNT(*)
              FROM events, periods
              WHERE status IN ('scheduled', 'in-progress')
                AND start_date ~ '^\\d{4}-\\d{2}-\\d{2}'
                AND start_date::timestamp >= periods.previous_start
                AND start_date::timestamp < periods.current_start
            ) AS upcoming_events_previous,
            (
              SELECT COUNT(*)
              FROM event_registrations, periods
              WHERE registered_at >= periods.current_start
            ) AS registered_events_current,
            (
              SELECT COUNT(*)
              FROM event_registrations, periods
              WHERE registered_at >= periods.previous_start
                AND registered_at < periods.current_start
            ) AS registered_events_previous
        )
        SELECT
          ((total_assets_current - total_assets_previous)::numeric / NULLIF(total_assets_previous, 0)) * 100 AS total_assets_trend_percentage,
          ((pending_requests_current - pending_requests_previous)::numeric / NULLIF(pending_requests_previous, 0)) * 100 AS pending_requests_trend_percentage,
          ((active_projects_current - active_projects_previous)::numeric / NULLIF(active_projects_previous, 0)) * 100 AS active_projects_trend_percentage,
          ((upcoming_events_current - upcoming_events_previous)::numeric / NULLIF(upcoming_events_previous, 0)) * 100 AS upcoming_events_trend_percentage,
          ((registered_events_current - registered_events_previous)::numeric / NULLIF(registered_events_previous, 0)) * 100 AS registered_events_trend_percentage
        FROM counts
      `);

    const trends = trendStats.rows[0] || {};

    const stats = {
      pendingRequests: parseCount(reqStats.rows[0].pending),
      pendingRequestsTrendPercentage: parseTrend(trends.pending_requests_trend_percentage),
      totalRequests: parseCount(reqStats.rows[0].total),
      approvedRequests: parseCount(reqStats.rows[0].approved),
      rejectedRequests: parseCount(reqStats.rows[0].rejected),
      activeProjects: parseCount(projStats.rows[0].active),
      activeProjectsTrendPercentage: parseTrend(trends.active_projects_trend_percentage),
      totalProjects: parseCount(projStats.rows[0].total),
      upcomingEvents: parseCount(evtStats.rows[0].upcoming),
      upcomingEventsTrendPercentage: parseTrend(trends.upcoming_events_trend_percentage),
      registeredEvents: parseCount(regStats.rows[0].count),
      registeredEventsTrendPercentage: parseTrend(trends.registered_events_trend_percentage),
      totalEvents: parseCount(evtStats.rows[0].total),
      maintenanceDue: parseCount(maintStats.rows[0].due),
      maintenanceInProgress: parseCount(maintStats.rows[0].in_progress),
      maintenanceScheduled: parseCount(maintStats.rows[0].scheduled),
      procurementOrders: parseCount(procStats.rows[0].total),
      pendingProcurement: parseCount(procStats.rows[0].pending),
      totalAssets: parseCount(invStats.rows[0].total),
      totalAssetsTrendPercentage: parseTrend(trends.total_assets_trend_percentage),
      availableAssets: parseCount(invStats.rows[0].available),
      inUseAssets: parseCount(invStats.rows[0].in_use),
      maintenanceAssets: parseCount(invStats.rows[0].maintenance),
      damagedAssets: parseCount(invStats.rows[0].damaged),
      activeAssignments: parseCount(assignmentStats.rows[0].active),
      pendingReturns: parseCount(returnStats.rows[0].pending),
      returnedThisMonth: parseCount(returnStats.rows[0].returned_this_month),
    };

    return NextResponse.json(stats);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
