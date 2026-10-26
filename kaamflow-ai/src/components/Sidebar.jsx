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
        <li onClick={props.onClose}>
          <Home size={20} />
          <span>Dashboard</span>
        </li>
        <li onClick={props.onClose}>
          <Wrench size={20} />
          <span>Repair Jobs</span>
        </li>
        <li onClick={props.onClose}>
          <Users size={20} />
          <span>Customers</span>
        </li>
        <li onClick={props.onClose}>
          <CreditCard size={20} />
          <span>Payments</span>
        </li>
        <li onClick={props.onClose}>
          <Sparkles size={20} />
          <span>AI Assistant</span>
        </li>
        <li onClick={props.onClose}>
          <BarChart3 size={20} />
          <span>Reports</span>
        </li>
        <li onClick={props.onClose}>
          <Settings size={20} />
          <span>Settings</span>
        </li>
      </ul>
    </div>
  );
}

export default Sidebar;