import React, { createContext, useContext, useMemo } from "react";
import { GlobalSettings, MenuSection } from "@/types/resume";

interface TemplateContextProps {
  templateId: string;
  menuSections: MenuSection[];
}

export interface SectionTitleComponentProps {
  globalSettings?: GlobalSettings;
  type: string;
  title?: string;
  showTitle?: boolean;
}

const TemplateContext = createContext<TemplateContextProps | undefined>(undefined);

const SectionTitleContext = createContext<
  React.ComponentType<SectionTitleComponentProps> | undefined
>(undefined);

export const TemplateProvider: React.FC<{
  templateId: string;
  menuSections: MenuSection[];
  children: React.ReactNode;
}> = ({ templateId, menuSections, children }) => {
  const value = useMemo(
    () => ({ templateId, menuSections }),
    [templateId, menuSections]
  );

  return (
    <TemplateContext.Provider value={value}>
      {children}
    </TemplateContext.Provider>
  );
};

export const SectionTitleProvider: React.FC<{
  component: React.ComponentType<SectionTitleComponentProps>;
  children: React.ReactNode;
}> = ({ component, children }) => {
  return (
    <SectionTitleContext.Provider value={component}>
      {children}
    </SectionTitleContext.Provider>
  );
};

export const useTemplateContext = () => {
  return useContext(TemplateContext);
};

export const useSectionTitle = (): React.ComponentType<SectionTitleComponentProps> => {
  const Component = useContext(SectionTitleContext);
  if (!Component) {
    throw new Error("useSectionTitle must be used within a SectionTitleProvider");
  }
  return Component;
};
