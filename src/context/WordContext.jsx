import { createContext, useContext, useState, useCallback } from "react";

const WordContext = createContext();

export function WordProvider({ children }) {
  const [activeTab, setActiveTab] = useState("generator");
  const [selectedWord, setSelectedWord] = useState("");
  const [pendingAction, setPendingAction] = useState(null);

  const sendToConstellation = useCallback((word) => {
    setSelectedWord(word);
    setActiveTab("constellation");
    setPendingAction({ type: "explore", word });
  }, []);

  const sendToGenerator = useCallback((word) => {
    setSelectedWord(word);
    setActiveTab("generator");
    setPendingAction({ type: "generate", word });
  }, []);

  const clearPendingAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  return (
    <WordContext.Provider
      value={{
        activeTab,
        setActiveTab,
        selectedWord,
        setSelectedWord,
        pendingAction,
        clearPendingAction,
        sendToConstellation,
        sendToGenerator,
      }}
    >
      {children}
    </WordContext.Provider>
  );
}

export const useWordContext = () => useContext(WordContext);
