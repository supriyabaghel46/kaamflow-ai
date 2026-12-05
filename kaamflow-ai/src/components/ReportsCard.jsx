function ReportsCard({ jobs }) {
  const totalCollected = jobs.reduce((sum, job) => sum + job.paid, 0);
  const totalPending = jobs.reduce((sum, job) => sum + (job.amount - job.paid), 0);
  const counts = {
    Pending: jobs.filter((job) => job.status === "Pending").length,
    "In Progress": jobs.filter((job) => job.status === "In Progress").length,
    Ready: jobs.filter((job) => job.status === "Ready").length,
    Delivered: jobs.filter((job) => job.status === "Delivered").length,
  };

  return (
    <div className="jobs-card">
      <div className="jobs-header">
        <h3>Reports</h3>
        <p className="customers-subtitle">Simple summary of your shop</p>
      </div>

      <div className="payments-summary">
        <div className="payment-summary-item">
          <p>Total Collected</p>
          <h3>₹ {totalCollected.toLocaleString("en-IN")}</h3>
        </div>
        <div className="payment-summary-item">
          <p>Total Pending</p>
          <h3>₹ {totalPending.toLocaleString("en-IN")}</h3>
        </div>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Status</th>
              <th>Jobs</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(counts).map(([status, count]) => (
              <tr key={status}>
                <td>{status}</td>
                <td><strong>{count}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ReportsCard;
