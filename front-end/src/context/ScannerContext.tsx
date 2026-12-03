import React, { createContext, useContext, useState, useRef } from 'react';

interface ScannerContextType {
  isScanModalOpen: boolean;
  openScanner: () => void;
  closeScanner: () => void;
  triggerFileInput: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

const ScannerContext = createContext<ScannerContextType | undefined>(undefined);

export const ScannerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openScanner = () => setIsScanModalOpen(true);
  const closeScanner = () => setIsScanModalOpen(false);
  const triggerFileInput = () => fileInputRef.current?.click();

  return (
    <ScannerContext.Provider
      value={{ isScanModalOpen, openScanner, closeScanner, triggerFileInput, fileInputRef }}
    >
      {children}
    </ScannerContext.Provider>
  );
};

export const useScanner = () => {
  const context = useContext(ScannerContext);
  if (!context) throw new Error('useScanner must be used within a ScannerProvider');
  return context;
};
