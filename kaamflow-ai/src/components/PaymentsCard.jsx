function PaymentsCard({ jobs }) {
  const totalCollected = jobs.reduce((sum, job) => sum + job.paid, 0);
  const totalPending = jobs.reduce((sum, job) => sum + (job.amount - job.paid), 0);

  return (
    <div className="jobs-card">
      <div className="jobs-header">
        <h3>Payments</h3>
        <p className="customers-subtitle">Track collected and pending amounts</p>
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
              <th>#</th>
              <th>Customer</th>
              <th>Amount</th>
              <th>Paid</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => {
              const balance = job.amount - job.paid;
              return (
                <tr key={job.id}>
                  <td>{job.id}</td>
                  <td><strong>{job.name}</strong></td>
                  <td>₹ {job.amount.toLocaleString("en-IN")}</td>
                  <td>₹ {job.paid.toLocaleString("en-IN")}</td>
                  <td className={balance > 0 ? "red-text" : "green-text"}>
                    ₹ {balance.toLocaleString("en-IN")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default PaymentsCard;
