import { useWordContext } from "../context/WordContext";

const TABS = [
  { id: "generator", label: "Name Generator" },
  { id: "constellation", label: "Word Constellation" },
];

export default function TabBar() {
  const { activeTab, setActiveTab } = useWordContext();

  return (
    <div className="tab-bar">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          className={`tab-button ${activeTab === tab.id ? "active" : ""}`}
          onClick={() => setActiveTab(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
