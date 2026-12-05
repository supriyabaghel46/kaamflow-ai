function SettingsCard({ onResetDemo, onLogout }) {
  function handleReset() {
    const sure = window.confirm("Reset jobs back to demo data? Your current changes will be lost.");
    if (sure) {
      onResetDemo();
    }
  }

  return (
    <div className="jobs-card">
      <div className="jobs-header">
        <h3>Settings</h3>
        <p className="customers-subtitle">Basic shop info (demo)</p>
      </div>

      <div className="settings-list">
        <p><strong>Shop:</strong> KaamFlow AI</p>
        <p><strong>Owner:</strong> Shivam</p>
        <p><strong>Data:</strong> Saved in the backend database (SQLite). Changes persist across refreshes.</p>
      </div>

      <button className="cancel-btn" onClick={handleReset}>Reset demo data</button>
      <button className="cancel-btn" onClick={onLogout}>Log out</button>
    </div>
  );
}

export default SettingsCard;
