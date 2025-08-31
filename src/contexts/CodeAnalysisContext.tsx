import React, { createContext, useState, useContext, ReactNode } from 'react';

// Define the shape of the context data
interface CodeAnalysisContextType {
  sourceCode: string | null;
  setSourceCode: (code: string | null) => void;
  analysisResults: string | null;
  setAnalysisResults: (results: string | null) => void;
  chatHistory: { role: 'user' | 'model'; content: string }[];
  setChatHistory: (history: { role: 'user' | 'model'; content: string }[]) => void;
  isAnalysisComplete: boolean;
  setIsAnalysisComplete: (isComplete: boolean) => void;
}

// Create the context with a default undefined value
const CodeAnalysisContext = createContext<CodeAnalysisContextType | undefined>(undefined);

// Define the props for the provider component
interface CodeAnalysisProviderProps {
  children: ReactNode;
}

// Create the provider component
export const CodeAnalysisProvider = ({ children }: CodeAnalysisProviderProps) => {
  const [sourceCode, setSourceCode] = useState<string | null>(null);
  const [analysisResults, setAnalysisResults] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'model'; content: string }[]>([]);
  const [isAnalysisComplete, setIsAnalysisComplete] = useState<boolean>(false);

  const value = {
    sourceCode,
    setSourceCode,
    analysisResults,
    setAnalysisResults,
    chatHistory,
    setChatHistory,
    isAnalysisComplete,
    setIsAnalysisComplete,
  };

  return (
    <CodeAnalysisContext.Provider value={value}>
      {children}
    </CodeAnalysisContext.Provider>
  );
};

// Create a custom hook for easy context consumption
export const useCodeAnalysis = () => {
  const context = useContext(CodeAnalysisContext);
  if (context === undefined) {
    throw new Error('useCodeAnalysis must be used within a CodeAnalysisProvider');
  }
  return context;
};
