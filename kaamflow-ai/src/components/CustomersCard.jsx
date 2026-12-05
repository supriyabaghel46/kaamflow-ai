function CustomersCard({ jobs }) {
  const customers = [];

  jobs.forEach((job) => {
    const existing = customers.find((customer) => customer.phone === job.phone);

    if (existing) {
      existing.jobs += 1;
      existing.total += job.amount;
      existing.paid += job.paid;
      if (!existing.devices.includes(job.device)) {
        existing.devices.push(job.device);
      }
    } else {
      customers.push({
        name: job.name,
        phone: job.phone,
        devices: [job.device],
        jobs: 1,
        total: job.amount,
        paid: job.paid,
      });
    }
  });

  return (
    <div className="jobs-card">
      <div className="jobs-header">
        <h3>Customers ({customers.length})</h3>
        <p className="customers-subtitle">Simple list made from your repair jobs</p>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Phone</th>
              <th>Devices</th>
              <th>Jobs</th>
              <th>Total</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer) => {
              const balance = customer.total - customer.paid;
              return (
                <tr key={customer.phone}>
                  <td><strong>{customer.name}</strong></td>
                  <td>{customer.phone}</td>
                  <td>{customer.devices.join(", ")}</td>
                  <td>{customer.jobs}</td>
                  <td>₹ {customer.total.toLocaleString("en-IN")}</td>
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

export default CustomersCard;
