import { Smartphone, Pencil, Trash2, IndianRupee } from "lucide-react";
import { useState, useEffect }  from "react";
function JobsTable({
  jobs,
  searchText,
  voiceJob,
  setVoiceJob,
  onCreateJob,
  onUpdateJob,
  onUpdateStatus,
  onDeleteJob,
  onAddPayment,
}) {
    
  
    const [form, setForm] = useState({
      name: "",
      phone: "",
      device: "",
      issue: "",
      fix: "",
      amount: "",
      advance: "",
      dueDate: "",
    });
    const [formError, setFormError] = useState("");
    const [voiceNotice, setVoiceNotice] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [editingId, setEditingId] = useState(null);
    const [paymentJobId, setPaymentJobId] = useState(null);
    const [paymentAmount, setPaymentAmount] = useState("");

    function handleChange(event) {
      const { name, value } = event.target;
      setForm({ ...form, [name]: value });
    }

    useEffect(() => {
      if (!voiceJob) return;

      // Copies an incoming voice payload into the editable form.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm((prevForm) => ({
        ...prevForm,
        name: voiceJob.name || prevForm.name,
        phone: voiceJob.phone || prevForm.phone,
        device: voiceJob.device || prevForm.device,
        issue: voiceJob.issue || prevForm.issue,
        fix: voiceJob.fix || prevForm.fix,
        amount: voiceJob.amount != null ? String(voiceJob.amount) : prevForm.amount,
        advance: voiceJob.paid != null ? String(voiceJob.paid) : prevForm.advance,
        dueDate: voiceJob.due ? toInputDate(voiceJob.due) : prevForm.dueDate,
      }));
      setEditingId(null);
      setFormError("");
      setVoiceNotice(
        voiceJob.source === "ai"
          ? "AI filled the form from your voice note — review it before saving."
          : "Filled the form from your voice note — review it before saving."
      );
      setVoiceJob(null);
    }, [voiceJob, setVoiceJob]);

    function formatDate(dateString) {
      if (!dateString) return "";
      const date = new Date(dateString + "T00:00:00");
      return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }

    function toInputDate(dateString) {
      if (!dateString) return "";
      const date = new Date(dateString);
      if (Number.isNaN(date.getTime())) return "";
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
  
    function getStatusClass(status) {
      return "status " + status.toLowerCase().replace(" ", "-");
    }
    function resetForm() {
      setForm({
        name: "",
        phone: "",
        device: "",
        issue: "",
        fix: "",
        amount: "",
        advance: "",
        dueDate: "",
      });
      setFormError("");
      setEditingId(null);
      setVoiceNotice("");
    }

    function startEdit(job) {
      setForm({
        name: job.name,
        phone: job.phone,
        device: job.device,
        issue: job.issue,
        fix: job.fix || "",
        amount: String(job.amount),
        advance: String(job.paid),
        dueDate: toInputDate(job.due),
      });
      setEditingId(job.id);
      setFormError("");
    }

    async function saveJob() {
      const name = form.name.trim();
      const phone = form.phone.trim();
      const device = form.device.trim();
      const issue = form.issue.trim();
      const fix = form.fix.trim();
      const amount = Number(form.amount);
      const advance = form.advance === "" ? 0 : Number(form.advance);

      if (!name) {
        setFormError("Customer name is required.");
        return;
      }
      if (!/^\d{10}$/.test(phone)) {
        setFormError("Phone number must be 10 digits.");
        return;
      }
      if (!device) {
        setFormError("Device is required.");
        return;
      }
      if (!issue) {
        setFormError("Issue is required.");
        return;
      }
      if (!form.amount || Number.isNaN(amount) || amount <= 0) {
        setFormError("Amount must be a number greater than 0.");
        return;
      }
      if (form.advance !== "" && (Number.isNaN(advance) || advance < 0)) {
        setFormError("Advance paid must be 0 or more.");
        return;
      }
      if (advance > amount) {
        setFormError("Advance cannot be more than the total amount.");
        return;
      }
      if (!form.dueDate) {
        setFormError("Due date is required.");
        return;
      }

      const payload = {
        name,
        phone,
        device,
        issue,
        fix,
        amount,
        paid: advance,
        due: formatDate(form.dueDate),
      };

      try {
        if (editingId) {
          await onUpdateJob(editingId, payload);
        } else {
          await onCreateJob(payload);
        }
        resetForm();
      } catch (err) {
        setFormError(err.message || "Could not save the job.");
      }
    }

    async function updateStatus(id, newStatus) {
      try {
        await onUpdateStatus(id, newStatus);
      } catch {
        // App-level error banner already shows the message.
      }
    }

    async function deleteJob(id) {
      const sure = window.confirm("Delete this job?");
      if (!sure) return;

      try {
        await onDeleteJob(id);
        if (editingId === id) resetForm();
        if (paymentJobId === id) {
          setPaymentJobId(null);
          setPaymentAmount("");
        }
      } catch {
        // App-level error banner already shows the message.
      }
    }

    function startPayment(job) {
      setPaymentJobId(job.id);
      setPaymentAmount("");
    }

    async function recordPayment(id) {
      const amount = Number(paymentAmount);
      if (Number.isNaN(amount) || amount <= 0) {
        window.alert("Enter a payment amount greater than 0.");
        return;
      }

      const job = jobs.find((j) => j.id === id);
      if (!job) return;
      const balance = job.amount - job.paid;
      if (amount > balance) {
        window.alert(`Payment cannot be more than balance (₹ ${balance}).`);
        return;
      }

      try {
        await onAddPayment(id, amount);
        setPaymentJobId(null);
        setPaymentAmount("");
      } catch (err) {
        window.alert(err.message || "Could not record the payment.");
      }
    }

    const visibleJobs = jobs.filter((job) => {
      const matchesSearch = `${job.name} ${job.device} ${job.id}`
        .toLowerCase()
        .includes(searchText.toLowerCase());
      const matchesStatus = statusFilter === "All" || job.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  
    return (
      <div className="jobs-card">
        <div className="jobs-header">
        <h3>Recent Repair Jobs ({jobs.length})</h3>
        <a href="#">View All</a>
        </div>

        <div className="add-job-form">
          <h4>{editingId ? `Edit Job ${editingId}` : "Add New Job"}</h4>
          <div className="form-grid">
            <input name="name" placeholder="Customer name" value={form.name} onChange={handleChange} />
            <input name="phone" placeholder="Phone number" value={form.phone} onChange={handleChange} />
            <input name="device" placeholder="Device" value={form.device} onChange={handleChange} />
            <input name="issue" placeholder="Issue" value={form.issue} onChange={handleChange} />
            <input name="fix" placeholder="Repair / fix note" value={form.fix} onChange={handleChange} />
            <input name="amount" type="number" placeholder="Amount (₹)" value={form.amount} onChange={handleChange} />
            <input name="advance" type="number" placeholder="Advance paid (₹)" value={form.advance} onChange={handleChange} />
            <input name="dueDate" type="date" value={form.dueDate} onChange={handleChange} />
            <button className="add-job-btn" onClick={saveJob}>
              {editingId ? "Save Changes" : "Add Job"}
            </button>
            {editingId && (
              <button className="cancel-btn" onClick={resetForm}>Cancel</button>
            )}
          </div>
          {formError && <p className="form-error">{formError}</p>}
          {voiceNotice && <p className="voice-notice">{voiceNotice}</p>}
        </div>

        <div className="filter-tabs">
          {["All", "Pending", "In Progress", "Ready", "Delivered"].map((status) => (
            <button
              key={status}
              className={statusFilter === status ? "filter-tab active" : "filter-tab"}
              onClick={() => setStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
  
        {}
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Customer</th>
                <th>Device</th>
                <th>Issue</th>
                <th>Status</th>
                <th>Amount</th>
                <th>Due Date</th>
                <th>Actions</th>
              </tr>
            </thead>
  
            <tbody>
            {visibleJobs.map((job) => (
                <tr key={job.id}>
                  <td>{job.id}</td>
                  <td>
                    <strong>{job.name}</strong>
                    <br />
                    <small>{job.phone}</small>
                  </td>
                  <td>
                    <span className="device-cell">
                        <Smartphone size={18} />
                        {job.device}
                    </span>
                  </td>
                  <td>
                    {job.issue}
                    <br />
                    <small>{job.fix}</small>
                  </td>
                  <td>
                    <select
                      className={getStatusClass(job.status)}
                      value={job.status}
                      onChange={(event) => updateStatus(job.id, event.target.value)}
                      >
                      <option>Pending</option>
                      <option>In Progress</option>
                      <option>Ready</option>
                      <option>Delivered</option>
                    </select>
                  </td>
                  <td>
                    <strong>₹ {job.amount}</strong>
                    <br />
                    <small className={job.paid === 0 ? "red-text" : "green-text"}>
                      ₹ {job.paid} paid
                    </small>
                  </td>
                  <td>{job.due}</td>
                  <td>
                  <button className="dots-btn" onClick={() => startEdit(job)}>
                      <Pencil size={18} />
                  </button>
                  <button className="dots-btn" onClick={() => startPayment(job)}>
                      <IndianRupee size={18} />
                  </button>
                  <button className="dots-btn" onClick={() => deleteJob(job.id)}>
                  <Trash2 size={18} />
                  </button>
                  {paymentJobId === job.id && (
                    <div className="payment-box">
                      <input
                        type="number"
                        placeholder="Payment ₹"
                        value={paymentAmount}
                        onChange={(event) => setPaymentAmount(event.target.value)}
                      />
                      <button className="add-job-btn" onClick={() => recordPayment(job.id)}>Save</button>
                      <button className="cancel-btn" onClick={() => { setPaymentJobId(null); setPaymentAmount(""); }}>Cancel</button>
                    </div>
                  )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  
  export default JobsTable;