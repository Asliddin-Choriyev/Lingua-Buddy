/**
 * Minimal safety-report storage for the MVP.
 *
 * IMPORTANT: this keeps reports in memory only (lost on restart) and the
 * /admin/reports endpoint in index.js is UNPROTECTED. Before shipping this
 * beyond a local demo, persist reports to a real database and put the
 * admin endpoint behind authentication.
 */

/** @type {{ reporterId: string, reportedId: string, reason: string, details: string, timestamp: string }[]} */
const reports = [];

function addReport(report) {
  reports.push(report);
  // Basic visibility for the MVP; swap for real logging/alerting later.
  console.log('[REPORT]', report);
  return report;
}

function getReports() {
  return reports;
}

module.exports = { addReport, getReports };
