import { Menu, Search, Bell } from "lucide-react";

function Topbar(props) {
  return (
    <div className="topbar">
      <button className="menu-btn" onClick={props.onMenuClick}>
        <Menu size={24} />
      </button>

      <div className="search-box">
        <Search size={18} />
        <input
          type="text"
          placeholder="Search jobs, customers or devices..."
          value={props.searchText}
          onChange={(event) => props.onSearchChange(event.target.value)}
        />
      </div>

      <Bell size={22} className="bell" />
      <div className="avatar">S</div>
    </div>
  );
}

export default Topbar;