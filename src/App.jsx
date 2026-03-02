import { useWordContext } from "./context/WordContext";
import Starfield from "./components/shared/Starfield";
import TabBar from "./components/TabBar";
import NameGeneratorTab from "./components/nameGenerator/NameGeneratorTab";
import WordConstellationTab from "./components/wordConstellation/WordConstellationTab";

export default function App() {
  const { activeTab } = useWordContext();

  return (
    <div className="app">
      <Starfield />
      <div className="app-content">
        <header className="app-header">
          <div className="brand">
            <div className="brand-orb" />
            <h1 className="brand-title">Namerrific</h1>
          </div>
          <TabBar />
        </header>
        <main className="app-main">
          <div style={{ display: activeTab === "generator" ? "block" : "none" }}>
            <NameGeneratorTab />
          </div>
          <div style={{ display: activeTab === "constellation" ? "flex" : "none", flexDirection: "column", height: "100%" }}>
            <WordConstellationTab />
          </div>
        </main>
        <footer className="app-footer">
          Namerrific — name generator + word constellation · data: ConceptNet · MIT
        </footer>
      </div>
    </div>
  );
}
