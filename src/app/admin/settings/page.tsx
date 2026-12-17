"use client";
 
import { useEffect, useState, useCallback } from "react";
import { getSiteSettings } from "@/actions/settings";
import { getPortfolioHero } from "@/actions/portfolio-hero";
import { HeaderSettingsForm } from "@/components/admin/HeaderSettingsForm";
import { PortfolioHeroForm } from "@/components/admin/PortfolioHeroForm";
 
export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<{ headerIcon: string | null } | null>(null);
  const [heroData, setHeroData] = useState<{ title: string; highlight: string; description: string } | null>(null);
  const [loading, setLoading] = useState(true);
 
  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsData, heroContent] = await Promise.all([
        getSiteSettings(),
        getPortfolioHero(),
      ]);
      setSettings(settingsData);
      setHeroData(heroContent);
    } catch (error) {
      console.error("Failed to load settings:", error);
    } finally {
      setLoading(false);
    }
  }, []);
 
  useEffect(() => {
    loadSettings();
  }, [loadSettings]);
 
  if (loading) return <div>Loading settings...</div>;
 
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Site Settings</h1>
          <p className="text-muted-foreground">Manage your homepage hero section, site-wide configurations, and header icon.</p>
        </div>
      </div>
 
      <div className="grid grid-cols-1 gap-6 max-w-2xl">
        <PortfolioHeroForm initialData={heroData} />
        <HeaderSettingsForm initialIcon={settings?.headerIcon || null} />
      </div>
    </div>
  );
}
