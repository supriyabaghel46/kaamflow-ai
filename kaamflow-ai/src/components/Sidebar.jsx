import {
  Home,
  Wrench,
  Users,
  CreditCard,
  Sparkles,
  BarChart3,
  Settings,
} from "lucide-react";

function Sidebar(props) {
  return (
    <div className={props.isOpen ? "sidebar open" : "sidebar"}>
      <div className="logo">
        <Wrench size={30} />
        <div>
          <h2>KaamFlow AI</h2>
          <p>Repair Shop Assistant</p>
        </div>
      </div>

      <ul>
        <li
          className={props.activePage === "Dashboard" ? "active" : ""}
          onClick={() => { props.onNavigate("Dashboard"); props.onClose(); }}
        >
          <Home size={20} />
          <span>Dashboard</span>
        </li>
        <li
          className={props.activePage === "Repair Jobs" ? "active" : ""}
          onClick={() => { props.onNavigate("Repair Jobs"); props.onClose(); }}
        >
          <Wrench size={20} />
          <span>Repair Jobs</span>
        </li>
        <li
          className={props.activePage === "Customers" ? "active" : ""}
          onClick={() => { props.onNavigate("Customers"); props.onClose(); }}
        >
          <Users size={20} />
          <span>Customers</span>
        </li>
        <li
          className={props.activePage === "Payments" ? "active" : ""}
          onClick={() => { props.onNavigate("Payments"); props.onClose(); }}
        >
          <CreditCard size={20} />
          <span>Payments</span>
        </li>
        <li
          className={props.activePage === "AI Assistant" ? "active" : ""}
          onClick={() => { props.onNavigate("AI Assistant"); props.onClose(); }}
        >
          <Sparkles size={20} />
          <span>AI Assistant</span>
        </li>
        <li
          className={props.activePage === "Reports" ? "active" : ""}
          onClick={() => { props.onNavigate("Reports"); props.onClose(); }}
        >
          <BarChart3 size={20} />
          <span>Reports</span>
        </li>
        <li
          className={props.activePage === "Settings" ? "active" : ""}
          onClick={() => { props.onNavigate("Settings"); props.onClose(); }}
        >
          <Settings size={20} />
          <span>Settings</span>
        </li>
      </ul>
    </div>
  );
}

export default Sidebar;