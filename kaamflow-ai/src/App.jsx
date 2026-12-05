import { useCallback, useEffect, useState } from "react";
import "./App.css";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import StatCard from "./components/StatCard";
import JobsTable from "./components/JobsTable";
import VoicePanel from "./components/VoicePanel";
import CustomersCard from "./components/CustomersCard";
import PaymentsCard from "./components/PaymentsCard";
import ReportsCard from "./components/ReportsCard";
import SettingsCard from "./components/SettingsCard";
import LoginCard from "./components/LoginCard";
import { ClipboardList, Settings, CheckCircle, IndianRupee } from "lucide-react";
import { api, getToken } from "./api";

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [voiceJob, setVoiceJob] = useState(null);
  const [activePage, setActivePage] = useState("Dashboard");
  const [authToken, setAuthToken] = useState(getToken());
  const [jobs, setJobs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshJobs = useCallback(async () => {
    try {
      const [jobsData, statsData] = await Promise.all([api.listJobs(), api.getStats()]);
      setJobs(jobsData);
      setStats(statsData);
      setError("");
    } catch (err) {
      if (err.status === 401) {
        api.logout();
        setAuthToken("");
        return;
      }
      setError(`Could not load jobs: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authToken) return;
    // Fetching from the API is an external sync; state is updated after the await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshJobs();
  }, [authToken, refreshJobs]);

  async function handleLogin(username, password) {
    await api.login(username, password);
    setAuthToken(getToken());
    setActivePage("Dashboard");
  }

  function handleLogout() {
    api.logout();
    setAuthToken("");
    setJobs([]);
    setStats(null);
    setError("");
  }

  async function runAction(action) {
    try {
      await action();
      await refreshJobs();
      setError("");
    } catch (err) {
      if (err.status === 401) {
        handleLogout();
        return;
      }
      setError(err.message);
      throw err;
    }
  }

  function handleCreateJob(payload) {
    return runAction(() => api.createJob(payload));
  }

  function handleUpdateJob(id, payload) {
    return runAction(() => api.updateJob(id, payload));
  }

  function handleUpdateStatus(id, status) {
    return runAction(() => api.updateStatus(id, status));
  }

  function handleDeleteJob(id) {
    return runAction(() => api.deleteJob(id));
  }

  function handleAddPayment(id, amount) {
    return runAction(() => api.addPayment(id, amount));
  }

  function resetDemoData() {
    return runAction(() => api.resetDemo());
  }

  const total = stats?.totalJobs ?? jobs.length;
  const inProgress = stats?.inProgress ?? jobs.filter((job) => job.status === "In Progress").length;
  const ready = stats?.ready ?? jobs.filter((job) => job.status === "Ready").length;
  const unpaidCount = stats?.unpaidJobs ?? jobs.filter((job) => job.paid < job.amount).length;
  const pendingAmount =
    stats?.pending ?? jobs.reduce((sum, job) => sum + (job.amount - job.paid), 0);
  const percent = (n) => (total === 0 ? 0 : Math.round((n / total) * 100));

  const jobsTable = (
    <JobsTable
      jobs={jobs}
      searchText={searchText}
      voiceJob={voiceJob}
      setVoiceJob={setVoiceJob}
      onCreateJob={handleCreateJob}
      onUpdateJob={handleUpdateJob}
      onUpdateStatus={handleUpdateStatus}
      onDeleteJob={handleDeleteJob}
      onAddPayment={handleAddPayment}
    />
  );

  if (!authToken) {
    return <LoginCard onLogin={handleLogin} />;
  }

  return (
    <div className="app">
      <Sidebar
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <div className="main">
        <Topbar
          onMenuClick={() => setMenuOpen(!menuOpen)}
          searchText={searchText}
          onSearchChange={setSearchText}
        />

        <div className="content">
          <h1>Welcome back, Shivam!</h1>
          <p>Here's what's happening in your repair shop today.</p>

          {error && <p className="form-error">{error}</p>}

          {activePage === "Dashboard" && (
            <>
              <div className="stats-grid">
                <StatCard
                  icon={<ClipboardList size={24} />}
                  title="Total Jobs"
                  value={total}
                  badge="All time"
                  text="Jobs in your shop"
                  color="blue"
                />
                <StatCard
                  icon={<Settings size={24} />}
                  title="In Progress"
                  value={inProgress}
                  badge={`${percent(inProgress)}%`}
                  text="Currently being repaired"
                  color="yellow"
                />
                <StatCard
                  icon={<CheckCircle size={24} />}
                  title="Ready for Pickup"
                  value={ready}
                  badge={`${percent(ready)}%`}
                  text="Completed and ready"
                  color="green"
                />
                <StatCard
                  icon={<IndianRupee size={24} />}
                  title="Pending Payments"
                  value={`₹ ${pendingAmount.toLocaleString("en-IN")}`}
                  badge={`${unpaidCount} jobs`}
                  text={`From ${unpaidCount} customers`}
                  color="red"
                />
              </div>

              <VoicePanel onUseJob={setVoiceJob} />
              {loading ? <p>Loading jobs...</p> : jobsTable}
              <CustomersCard jobs={jobs} />
            </>
          )}

          {activePage === "Repair Jobs" && (loading ? <p>Loading jobs...</p> : jobsTable)}

          {activePage === "Customers" && <CustomersCard jobs={jobs} />}
          {activePage === "Payments" && <PaymentsCard jobs={jobs} />}
          {activePage === "Reports" && <ReportsCard jobs={jobs} />}

          {activePage === "AI Assistant" && (
            <>
              <VoicePanel onUseJob={setVoiceJob} />
              <div className="jobs-card">
                <h3>How to use AI Assistant</h3>
                <p className="coming-soon">
                  Record the customer's voice note, review the text, then click "Use in form" to fill the whole job form. You can edit any field before saving.
                </p>
              </div>
            </>
          )}

          {activePage === "Settings" && (
            <SettingsCard onResetDemo={resetDemoData} onLogout={handleLogout} />
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
