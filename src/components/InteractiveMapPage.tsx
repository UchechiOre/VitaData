import React, { useState, useEffect, useRef, useMemo } from "react";
import { 
  Search, MapPin, AlertTriangle, ShieldCheck, HelpCircle, Activity, 
  ArrowRight, Compass, Info, Layers, Droplets, Utensils, HeartPulse, 
  GraduationCap, CloudRain, Sparkles, AlertCircle, Eye, RefreshCw, 
  TrendingUp, TrendingDown, Clipboard, CheckCircle, ShieldAlert,
  Users, Home, ZoomIn, ZoomOut
} from "lucide-react";
import { UserProfile, FieldReport } from "../types";

interface InteractiveMapPageProps {
  user: UserProfile | null;
  reports: FieldReport[];
}

export interface LgaIndicator {
  name: string;
  state: string;
  povertyIndex: number;
  overallScore: number;
  foodInsecurity: number;
  healthDeficit: number;
  educationDisruption: number;
  waterScarcity: number;
  sanitationRisk: number;
  floodRisk: number;
  population: number;
  households: number;
  coordinates: [number, number]; // [lat, lng]
}

type MapLayerType = 
  | 'all' 
  | 'poverty' 
  | 'food' 
  | 'health' 
  | 'education' 
  | 'flood' 
  | 'water' 
  | 'sanitation' 
  | 'ai';

// 15 Comprehensive high-fidelity Nigeria LGA profiles with coordinates and indices
const NIGERIA_LGAS: Record<string, LgaIndicator> = {
  "Ungogo": {
    name: "Ungogo",
    state: "Kano State",
    povertyIndex: 72,
    overallScore: 78,
    foodInsecurity: 82,
    healthDeficit: 74,
    educationDisruption: 68,
    waterScarcity: 89,
    sanitationRisk: 81,
    floodRisk: 55,
    population: 369000,
    households: 65000,
    coordinates: [12.0911, 8.5083]
  },
  "Kano Municipal": {
    name: "Kano Municipal",
    state: "Kano State",
    povertyIndex: 64,
    overallScore: 68,
    foodInsecurity: 76,
    healthDeficit: 70,
    educationDisruption: 58,
    waterScarcity: 72,
    sanitationRisk: 68,
    floodRisk: 45,
    population: 455000,
    households: 82000,
    coordinates: [11.9964, 8.5167]
  },
  "Gwale": {
    name: "Gwale",
    state: "Kano State",
    povertyIndex: 52,
    overallScore: 63,
    foodInsecurity: 64,
    healthDeficit: 62,
    educationDisruption: 48,
    waterScarcity: 70,
    sanitationRisk: 59,
    floodRisk: 38,
    population: 298000,
    households: 54000,
    coordinates: [12.0031, 8.4900]
  },
  "Tarauni": {
    name: "Tarauni",
    state: "Kano State",
    povertyIndex: 70,
    overallScore: 73,
    foodInsecurity: 70,
    healthDeficit: 81,
    educationDisruption: 63,
    waterScarcity: 84,
    sanitationRisk: 75,
    floodRisk: 42,
    population: 285123,
    households: 42000,
    coordinates: [11.9686, 8.5583]
  },
  "Fagge": {
    name: "Fagge",
    state: "Kano State",
    povertyIndex: 58,
    overallScore: 55,
    foodInsecurity: 58,
    healthDeficit: 55,
    educationDisruption: 50,
    waterScarcity: 62,
    sanitationRisk: 60,
    floodRisk: 32,
    population: 245612,
    households: 38000,
    coordinates: [12.0164, 8.5283]
  },
  "Dala": {
    name: "Dala",
    state: "Kano State",
    povertyIndex: 50,
    overallScore: 45,
    foodInsecurity: 50,
    healthDeficit: 45,
    educationDisruption: 40,
    waterScarcity: 48,
    sanitationRisk: 42,
    floodRisk: 28,
    population: 418221,
    households: 71000,
    coordinates: [12.0111, 8.5014]
  },
  "Alimosho": {
    name: "Alimosho",
    state: "Lagos State",
    povertyIndex: 28,
    overallScore: 47,
    foodInsecurity: 35,
    healthDeficit: 42,
    educationDisruption: 30,
    waterScarcity: 55,
    sanitationRisk: 61,
    floodRisk: 82,
    population: 1280000,
    households: 245000,
    coordinates: [6.6014, 3.2433]
  },
  "Ikeja": {
    name: "Ikeja",
    state: "Lagos State",
    povertyIndex: 14,
    overallScore: 24,
    foodInsecurity: 22,
    healthDeficit: 25,
    educationDisruption: 18,
    waterScarcity: 34,
    sanitationRisk: 30,
    floodRisk: 48,
    population: 313000,
    households: 72000,
    coordinates: [6.6018, 3.3515]
  },
  "Abuja Municipal": {
    name: "Abuja Municipal",
    state: "FCT",
    povertyIndex: 22,
    overallScore: 32,
    foodInsecurity: 30,
    healthDeficit: 28,
    educationDisruption: 25,
    waterScarcity: 45,
    sanitationRisk: 38,
    floodRisk: 30,
    population: 776000,
    households: 148000,
    coordinates: [9.0578, 7.4951]
  },
  "Port Harcourt": {
    name: "Port Harcourt",
    state: "Rivers State",
    povertyIndex: 34,
    overallScore: 50,
    foodInsecurity: 40,
    healthDeficit: 45,
    educationDisruption: 32,
    waterScarcity: 58,
    sanitationRisk: 63,
    floodRisk: 78,
    population: 538000,
    households: 110000,
    coordinates: [4.8156, 7.0498]
  },
  "Ibadan North": {
    name: "Ibadan North",
    state: "Oyo State",
    povertyIndex: 38,
    overallScore: 44,
    foodInsecurity: 48,
    healthDeficit: 39,
    educationDisruption: 35,
    waterScarcity: 52,
    sanitationRisk: 48,
    floodRisk: 50,
    population: 856005,
    households: 198000,
    coordinates: [7.4125, 3.9056]
  },
  "Kaduna North": {
    name: "Kaduna North",
    state: "Kaduna State",
    povertyIndex: 56,
    overallScore: 62,
    foodInsecurity: 68,
    healthDeficit: 60,
    educationDisruption: 65,
    waterScarcity: 75,
    sanitationRisk: 62,
    floodRisk: 40,
    population: 424000,
    households: 80000,
    coordinates: [10.5186, 7.4358]
  },
  "Maiduguri": {
    name: "Maiduguri",
    state: "Borno State",
    povertyIndex: 88,
    overallScore: 87,
    foodInsecurity: 92,
    healthDeficit: 89,
    educationDisruption: 85,
    waterScarcity: 94,
    sanitationRisk: 90,
    floodRisk: 65,
    population: 1120000,
    households: 190000,
    coordinates: [11.8311, 13.1509]
  },
  "Enugu North": {
    name: "Enugu North",
    state: "Enugu State",
    povertyIndex: 36,
    overallScore: 41,
    foodInsecurity: 42,
    healthDeficit: 35,
    educationDisruption: 29,
    waterScarcity: 64,
    sanitationRisk: 52,
    floodRisk: 25,
    population: 373000,
    households: 75000,
    coordinates: [6.4518, 7.5089]
  },
  "Bwari": {
    name: "Bwari",
    state: "FCT",
    povertyIndex: 45,
    overallScore: 48,
    foodInsecurity: 50,
    healthDeficit: 52,
    educationDisruption: 41,
    waterScarcity: 63,
    sanitationRisk: 55,
    floodRisk: 35,
    population: 223000,
    households: 49000,
    coordinates: [9.2875, 7.3792]
  }
};

const defaultLgaList = Object.keys(NIGERIA_LGAS);

export default function InteractiveMapPage({ user, reports }: InteractiveMapPageProps) {
  // Check if current user is Community Health Worker or Beneficiary
  const userLocalArea = user?.localArea || "";
  const isLocalUser = user && (user.role === 'beneficiary' || user.role === 'contributor');

  // Load correct LGA indicator values, lazily dynamic mapping of custom locations
  const getLgaIndicator = (name: string): LgaIndicator => {
    const matchKey = Object.keys(NIGERIA_LGAS).find(k => k.toLowerCase() === name.toLowerCase());
    if (matchKey) {
      return NIGERIA_LGAS[matchKey];
    }
    
    // Generate randomized but fully stable contextual metrics if user local area is custom
    const seed = name.length || 10;
    const isKanoLocation = name.toLowerCase().includes("kano") || name.toLowerCase().includes("ungogo") || name.toLowerCase().includes("gwale");
    return {
      name: name,
      state: isKanoLocation ? "Kano State" : "General Region",
      povertyIndex: Math.abs(45 + (seed % 35)),
      overallScore: Math.abs(50 + (seed % 30)),
      foodInsecurity: Math.abs(55 + (seed % 25)),
      healthDeficit: Math.abs(48 + (seed % 35)),
      educationDisruption: Math.abs(40 + (seed % 30)),
      waterScarcity: Math.abs(52 + (seed % 35)),
      sanitationRisk: Math.abs(45 + (seed % 30)),
      floodRisk: Math.abs(30 + (seed % 45)),
      population: 280000 + (seed * 1150),
      households: 52000 + (seed * 220),
      coordinates: [9.0578 + ((seed % 10) * 0.12) - 0.5, 7.4951 + ((seed % 7) * 0.14) - 0.35]
    };
  };

  // State management
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegionName, setSelectedRegionName] = useState<string>(() => {
    if (isLocalUser && userLocalArea) {
      return userLocalArea;
    }
    return "Kano Municipal";
  });
  
  const [activeLayer, setActiveLayer] = useState<MapLayerType>('all');
  const [showActiveIncidentsOnly, setShowActiveIncidentsOnly] = useState(true);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [mapRenderError, setMapRenderError] = useState<string | null>(null);
  const [mapZoom, setMapZoom] = useState(isLocalUser ? 12 : 6);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const layerGroupsRef = useRef<{ [key: string]: any }>({});
  const leafletCirclesMarkers = useRef<any[]>([]);

  // Restrict selected region to user's local area for CHW / Beneficiary
  useEffect(() => {
    if (isLocalUser && userLocalArea) {
      setSelectedRegionName(userLocalArea);
      setMapZoom(12);
    }
  }, [isLocalUser, userLocalArea]);

  // Load dynamically generated or predefined active LGA data list
  const activeLgas = useMemo(() => {
    let list = [...defaultLgaList];
    if (isLocalUser && userLocalArea) {
      // For local users, limit dataset exclusively to their custom area
      const exists = list.some(k => k.toLowerCase() === userLocalArea.toLowerCase());
      return exists ? [userLocalArea] : [userLocalArea];
    }
    return list;
  }, [isLocalUser, userLocalArea]);

  // Handle auto-appended custom location items
  const selectedLgaData = useMemo(() => {
    return getLgaIndicator(selectedRegionName);
  }, [selectedRegionName]);

  // Filter locations for left panel search (only available to non-CHW/Beneficiary users)
  const filteredLgas = useMemo(() => {
    if (isLocalUser) return [selectedRegionName];
    if (!searchQuery.trim()) return activeLgas;
    return activeLgas.filter(l => 
      l.toLowerCase().includes(searchQuery.toLowerCase()) || 
      getLgaIndicator(l).state.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [activeLgas, searchQuery, isLocalUser, selectedRegionName]);

  // Dynamically load Leaflet CDN scripts on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ((window as any).L) {
      setLeafletLoaded(true);
      return;
    }

    try {
      // Insert Leaflet Stylesheet
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      link.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
      link.crossOrigin = "";
      document.head.appendChild(link);

      // Insert Leaflet Script
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
      script.crossOrigin = "";
      script.async = true;
      script.onload = () => {
        setLeafletLoaded(true);
      };
      script.onerror = () => {
        setMapRenderError("Could not download map services. Loaded backup canvas.");
      };
      document.head.appendChild(script);
    } catch (err: any) {
      console.error("Leaflet loading exception:", err);
      setMapRenderError(err.message || "Failed initialization");
    }
  }, []);

  // Determine severity values color codes
  const getColorForValue = (value: number) => {
    if (value >= 80) return "#ef4444"; // Red Critical
    if (value >= 65) return "#f97316"; // Orange High
    if (value >= 50) return "#eab308"; // Yellow Amber
    return "#10b981"; // Green Low
  };

  const getSeverityLabel = (value: number) => {
    if (value >= 80) return { text: "Critical", bg: "bg-red-500/10 border-red-500/30 text-red-500 dark:text-red-400" };
    if (value >= 65) return { text: "High", bg: "bg-orange-500/10 border-orange-500/30 text-orange-500 dark:text-orange-400" };
    if (value >= 50) return { text: "Moderate", bg: "bg-amber-500/10 border-amber-500/30 text-amber-500 dark:text-amber-400" };
    return { text: "Low", bg: "bg-emerald-500/10 border-emerald-500/30 text-emerald-500 dark:text-emerald-400" };
  };

  const currentLayerValue = (lga: LgaIndicator, layer: MapLayerType): number => {
    switch (layer) {
      case 'poverty': return lga.povertyIndex;
      case 'food': return lga.foodInsecurity;
      case 'health': return lga.healthDeficit;
      case 'education': return lga.educationDisruption;
      case 'flood': return lga.floodRisk;
      case 'water': return lga.waterScarcity;
      case 'sanitation': return lga.sanitationRisk;
      case 'ai': return Math.min(100, Math.round(lga.overallScore * 1.08));
      case 'all':
      default:
        return lga.overallScore;
    }
  };

  const currentLayerName = (layer: MapLayerType): string => {
    switch (layer) {
      case 'poverty': return "Poverty Index Layer";
      case 'food': return "Food Security Layer";
      case 'health': return "Health Deficit Layer";
      case 'education': return "Education Disruption Layer";
      case 'flood': return "Flood Hazard Layer";
      case 'water': return "Water Scarcity Layer";
      case 'sanitation': return "Sanitation Stress Layer";
      case 'ai': return "AI Predictive Risk Layer";
      case 'all':
      default:
        return "Composite Overall Risk Layer";
    }
  };

  // Render & Synchronize Leaflet map instance
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    // Remove previous instance if it exists
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    try {
      // Determine initial focus coordinate based on local environment restrictions
      const defaultCoord: [number, number] = isLocalUser 
        ? selectedLgaData.coordinates 
        : [9.0820, 8.6753]; // Country center

      const initialZoom = isLocalUser ? 12 : 6;

      const map = L.map(mapContainerRef.current, {
        center: defaultCoord,
        zoom: initialZoom,
        zoomControl: false,
        attributionControl: true,
        scrollWheelZoom: true,
      });

      mapInstanceRef.current = map;

      // Add Satellite Imagery beneath
      const satelliteLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 18,
          attribution: 'Tiles &copy; Esri &mdash; HQ Satellite Imagery'
        }
      ).addTo(map);

      // Add Hybrid Places/Labels Layer Overlay for absolute clarity
      const labelOverlay = L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
          opacity: 0.85
        }
      ).addTo(map);

      // Store in references
      layerGroupsRef.current['satellite'] = satelliteLayer;
      layerGroupsRef.current['hybrid'] = labelOverlay;

      // Add subtle zoom control at top right
      L.control.zoom({
        position: 'topright'
      }).addTo(map);

      // Track map zoom levels
      map.on('zoomend', () => {
        setMapZoom(map.getZoom());
      });

    } catch (err) {
      console.error("Leaflet map mounting failed:", err);
      setMapRenderError("Could not initialize satellite map. Rendering coordinates index database.");
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [leafletLoaded, isLocalUser]);

  // Synchronize Circle Markers, heatzones and tooltips whenever active dataset, layer or selections change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !leafletLoaded) return;
    const L = (window as any).L;
    if (!L) return;

    // Clear previous circle indicators
    leafletCirclesMarkers.current.forEach(m => map.removeLayer(m));
    leafletCirclesMarkers.current = [];

    // Plot all active LGAs onto the satellite map
    const listToDraw = isLocalUser ? [selectedRegionName] : activeLgas;

    listToDraw.forEach(lgaName => {
      const lga = getLgaIndicator(lgaName);
      const isSelected = selectedRegionName.toLowerCase() === lgaName.toLowerCase();
      const val = currentLayerValue(lga, activeLayer);
      const hexColor = getColorForValue(val);

      // Dynamically scale radius based on current mapZoom so it is beautifully visible in LGA area
      const baseRadio = isSelected ? 45000 : 30000;
      const computedRadius = Math.max(1500, baseRadio * Math.pow(2, 6 - mapZoom));

      // Heat Circle representing hazard range
      const ringCircle = L.circle(lga.coordinates, {
        color: hexColor,
        fillColor: hexColor,
        fillOpacity: isSelected ? 0.6 : 0.4,
        radius: computedRadius,
        weight: isSelected ? 4.5 : 2,
        className: isSelected ? "animate-pulse" : ""
      }).addTo(map);

      // Bind elegant mouse events
      ringCircle.on('click', () => {
        if (!isLocalUser) {
          setSelectedRegionName(lga.name);
        }
      });

      // Bind detailed Tooltip
      const sevWord = getSeverityLabel(val).text;
      const popupContent = `
        <div style="font-family: inherit; padding: 6px; min-width: 140px;" class="text-xs">
          <strong style="color: #1e293b; font-size: 11px; display: block; margin-bottom: 2px;">${lga.name} (${lga.state})</strong>
          <div style="display: flex; justify-content: space-between; margin-top: 4px;">
            <span style="color: #64748b;">${currentLayerName(activeLayer)}:</span>
            <strong style="color: ${hexColor}; font-weight: 700;">${val}%</strong>
          </div>
          <p style="font-size: 9px; color: #94a3b8; margin-top: 3px; font-style: italic;">
            ${isSelected ? "★ Currently Inspected" : "Click to select and view breakdown"}
          </p>
        </div>
      `;

      ringCircle.bindTooltip(popupContent, {
        permanent: isSelected,
        direction: 'top',
        opacity: 0.95
      });

      leafletCirclesMarkers.current.push(ringCircle);
    });

    // Plot incident reports on the map when Report Markers Overlay is toggled on (active)
    if (showActiveIncidentsOnly && reports && reports.length > 0) {
      reports.forEach((rep) => {
        if (rep.isDeleted) return;
        
        const lat = rep.latitude || 12.0024;
        const lng = rep.longitude || 8.5912;
        
        const repSeverity = rep.severity || "High";
        const pinColor = repSeverity === "Critical" ? "#ef4444" : repSeverity === "High" ? "#f97316" : "#eab308";
        
        // Circular custom beacon marker
        const repMarker = L.circleMarker([lat, lng], {
          radius: 9,
          fillColor: pinColor,
          color: "#ffffff",
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9,
          className: "animate-pulse cursor-pointer"
        }).addTo(map);

        const popupContent = `
          <div style="font-family: sans-serif; padding: 6px; min-width: 160px; max-width: 220px;" class="text-xs">
            <span style="display: inline-block; padding: 1px 5px; font-weight: 800; border-radius: 4px; font-size: 8px; text-transform: uppercase; margin-bottom: 4px; background: ${pinColor}; color: white;">
              ${repSeverity} Alert
            </span>
            <strong style="color: #0f172a; font-size: 11px; display: block; margin-bottom: 3px;">${rep.incidentType}</strong>
            <p style="font-size: 9.5px; color: #475569; margin: 3px 0; line-height: 1.25;">
              ${rep.description}
            </p>
            <div style="font-size: 8px; color: #64748b; margin-top: 5px; border-top: 1px solid #f1f5f9; padding-top: 3px; display: flex; justify-content: space-between;">
              <span>📍 ${rep.location.split(",")[0]}</span>
              <span>${new Date(rep.createdAt || Date.now()).toLocaleDateString([], {month: 'short', day: 'numeric'})}</span>
            </div>
          </div>
        `;

        repMarker.bindPopup(popupContent, { minWidth: 160 });
        repMarker.bindTooltip(`${rep.incidentType} (${repSeverity})`, { direction: 'top' });

        leafletCirclesMarkers.current.push(repMarker);
      });
    }

    // Zoom and pan map frame dynamically based on current selection
    const targetLga = getLgaIndicator(selectedRegionName);
    if (targetLga && map) {
      const currentZoom = map.getZoom();
      // Keep a nice overview zoom instead of zooming into a tight view, focusing on whole Nigeria landscape comfort
      const targetZoom = isLocalUser ? 12 : (currentZoom > 8 ? currentZoom : 7.5);
      map.setView(targetLga.coordinates, targetZoom, {
        animate: true,
        duration: 0.8
      });
    }

  }, [leafletLoaded, activeLgas, activeLayer, selectedRegionName, isLocalUser, mapZoom, showActiveIncidentsOnly, reports]);

  // Compute local active alerts corresponding to active LGA
  const contextualAlerts = useMemo(() => {
    // Collect alerts matching search prefix
    const activeFromReports = reports.filter(r => 
      !r.isDeleted && 
      (r.location.toLowerCase().includes(selectedRegionName.toLowerCase()) || 
       selectedRegionName.toLowerCase().includes(r.location.toLowerCase()))
    );

    const mappedReportsAlerts = activeFromReports.map(r => ({
      type: r.incidentType,
      location: r.location,
      severity: r.severity || "High",
      time: new Date(r.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }));

    // Generate beautiful situational alerts if database does not contain matches for the selected area
    const generatedAlerts = [];
    if (selectedLgaData.foodInsecurity >= 75) {
      generatedAlerts.push({
        type: "Acute Crop Outflow Alert",
        location: selectedLgaData.name,
        severity: "Critical",
        time: "Issued 3 hours ago"
      });
    }
    if (selectedLgaData.waterScarcity >= 80) {
      generatedAlerts.push({
        type: "Borehole Aquifer Siltation Deficit",
        location: selectedLgaData.name,
        severity: "Critical",
        time: "Issued 12 hours ago"
      });
    }
    if (selectedLgaData.floodRisk >= 70) {
      generatedAlerts.push({
        type: "Flash Flood Pathway Blocked",
        location: selectedLgaData.name,
        severity: "High",
        time: "Issued 5 hours ago"
      });
    }
    if (selectedLgaData.healthDeficit >= 60) {
      generatedAlerts.push({
        type: "Malaria Vector Proliferation Survey",
        location: selectedLgaData.name,
        severity: "Moderate",
        time: "Issued 1 day ago"
      });
    }

    return [...mappedReportsAlerts, ...generatedAlerts].slice(0, 3);
  }, [reports, selectedRegionName, selectedLgaData]);

  // AI Predictor Forecast contextual calculation
  const aiWidgetDetails = useMemo(() => {
    const name = selectedLgaData.name;
    const isNorth = name.includes("Kano") || name.includes("Ungogo") || name.includes("Gwale") || name.includes("Maiduguri") || name.includes("Kaduna");
    const baselineText = isNorth 
      ? `Food Security indicators and acute water access are projected to tighten by 12% within the next 30 days due to hot regional air patterns.` 
      : `Urban water runoff, water drainage blockages, and flood indicators predicted to escalate by 24% under upcoming wet coastal precipitation.`;

    const recommendation = isNorth
      ? `Establish secondary clean water tanks, distribute fortified seed buffers, and trigger mobile vaccine drives.`
      : `Launch municipal drainage cleanup campaigns, enforce floodway blockages bans, and prep evacuation shelters.`;

    return {
      forecast: baselineText,
      trend: isNorth ? "UPWARD PRESSURE (91% CONFIDENCE)" : "HIGH PRECIPITATION RISK (88% CONFIDENCE)",
      score: selectedLgaData.overallScore + 6,
      intervention: recommendation
    };
  }, [selectedLgaData]);

  return (
    <div className="space-y-6" id="interactive-national-map-dashboard">
      
      {/* Header telemetry ribbon */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-5 rounded-2xl shadow-xs backdrop-blur-md">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <h1 className="text-lg font-black tracking-tight text-slate-900 dark:text-white font-sans">
              National Socioeconomic Vulnerability Telemetry Platform
            </h1>
          </div>
          <p className="text-slate-550 dark:text-gray-400 text-xs">
            Joint World Bank Intelligence & National Early Warning Portal (ArcGIS Unified Interface Node)
          </p>
        </div>

        {isLocalUser && userLocalArea && (
          <div className="flex items-center space-x-3 bg-orange-500/10 border border-orange-500/20 px-4 py-2 rounded-xl text-orange-600 dark:text-orange-400 text-xs font-semibold">
            <Compass className="h-4 w-4 animate-spin" />
            <span>Geo-Locked Mode: Focus base constrained to <strong>{userLocalArea}</strong></span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* PANEL 1: LEFT CONFIGURATION & SEARCH (TAKEN AWAY COMPLETELY FOR CHW & BENEFICIARIES) */}
        {!isLocalUser && (
          <div className="lg:col-span-3 flex flex-col space-y-4 animate-fade-in">
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200/60 dark:border-slate-800 p-5 shadow-xs space-y-4 flex-1 flex flex-col">
              
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                  <Layers className="h-4 w-4 text-orange-500" />
                  <span>Location Locator & Filters</span>
                </h2>
                <p className="text-[10px] text-gray-400 mt-1 leading-normal">
                  Search wards or provinces across active deployment regions.
                </p>
              </div>

              {/* Locator Search Block */}
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Query LGA, State, Location..."
                  className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 pl-9 pr-8 text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-orange-500/50"
                />
                <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-3.5 text-[10px] font-bold text-gray-400 hover:text-slate-600 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Incidents Overlay switch */}
              <div className="flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800/50">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">Report Markers Overlay</span>
                  <span className="text-[9px] text-gray-400 block font-normal text-slate-400">Map local incident reports in GIS</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowActiveIncidentsOnly(!showActiveIncidentsOnly)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                    showActiveIncidentsOnly ? "bg-orange-500" : "bg-slate-300 dark:bg-slate-800"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-all ${
                      showActiveIncidentsOnly ? "translate-x-4.5" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Search results catalog */}
              <div className="space-y-1.5 overflow-y-auto max-h-[300px] flex-1 pr-1" id="national-lga-scroll-rail">
                {filteredLgas.length > 0 ? (
                  filteredLgas.map((name) => {
                    const lga = getLgaIndicator(name);
                    const isSelected = selectedRegionName.toLowerCase() === name.toLowerCase();
                    const val = currentLayerValue(lga, activeLayer);
                    const color = getColorForValue(val);

                    return (
                      <button
                        key={name}
                        onClick={() => setSelectedRegionName(name)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition cursor-pointer text-xs ${
                          isSelected 
                            ? "bg-orange-500/10 border-orange-500/30 text-orange-600 dark:text-orange-400 font-bold" 
                            : "bg-transparent border-slate-150/40 dark:border-slate-800/40 text-slate-700 dark:text-gray-300 hover:bg-slate-50 dark:hover:bg-slate-950"
                        }`}
                      >
                        <div className="flex items-center space-x-2.5 truncate">
                          <MapPin className={`h-4 w-4 shrink-0 ${isSelected ? "text-orange-500" : "text-slate-400"}`} />
                          <div className="truncate">
                            <span className="block truncate font-medium">{name}</span>
                            <span className="text-[9px] text-gray-400 block font-normal">{lga.state}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-1.5 shrink-0 pl-1">
                          <span className="font-mono text-[10px] font-bold">{val}%</span>
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="text-center py-12">
                    <AlertCircle className="h-6 w-6 text-slate-300 mx-auto" />
                    <span className="text-xs text-slate-400 mt-2 block">No matching LGAs found.</span>
                  </div>
                )}
              </div>

            </div>

            {/* Poverty Indicator Legend Guide */}
            <div className="bg-white/90 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 p-5 rounded-2xl space-y-3 shadow-xs">
              <h4 className="text-[10px] font-bold font-mono uppercase tracking-wider text-gray-400">Poverty Indicators scale</h4>
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="p-2 border border-red-500/10 bg-red-500/5 rounded-xl flex items-center space-x-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  <span className="font-bold text-red-650 dark:text-red-400">&ge;80% Critical</span>
                </div>
                <div className="p-2 border border-orange-500/10 bg-orange-500/5 rounded-xl flex items-center space-x-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                  <span className="font-bold text-orange-650 dark:text-orange-400">65-79% High</span>
                </div>
                <div className="p-2 border border-yellow-500/10 bg-yellow-500/5 rounded-xl flex items-center space-x-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                  <span className="font-bold text-yellow-650 dark:text-yellow-400">50-64% Mod</span>
                </div>
                <div className="p-2 border border-emerald-500/10 bg-emerald-500/5 rounded-xl flex items-center space-x-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="font-bold text-emerald-650 dark:text-emerald-400">&lt;50% Standard</span>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* PANEL 2: MAIN SATELLITE MAP CORE VIEWPORT */}
        <div className={`${isLocalUser ? "lg:col-span-8" : "lg:col-span-6"} flex flex-col space-y-4`}>
          <div className="bg-slate-900 rounded-2xl border border-slate-250 dark:border-slate-800/80 shadow-md flex-1 flex flex-col overflow-hidden relative min-h-[500px]">
            
            {/* Top map ribbon overlay */}
            <div className="absolute top-4 left-4 z-10 flex flex-wrap gap-2 pointer-events-none">
              
              {/* Glassmorphic Inspecting Card */}
              <div className="bg-slate-950/85 backdrop-blur-md rounded-xl p-3 border border-slate-700/60 pointer-events-auto shadow-lg max-w-xs transition">
                <span className="text-[8px] font-bold font-mono text-slate-400 block uppercase tracking-wider">Inspecting Geographic Node</span>
                <span className="text-xs font-black text-white block mt-0.5 truncate">{selectedLgaData.name} ({selectedLgaData.state})</span>
                <div className="flex items-center space-x-2.5 mt-1.5">
                  <span className={`inline-block text-[9px] font-black font-mono border px-2 py-0.5 rounded leading-none uppercase tracking-wider ${getSeverityLabel(currentLayerValue(selectedLgaData, activeLayer)).bg}`}>
                    {currentLayerName(activeLayer)}: <span className="font-black underline">{currentLayerValue(selectedLgaData, activeLayer)}%</span>
                  </span>
                </div>
              </div>

              {/* Geographic Coordination Badge */}
              <div className="bg-slate-950/85 backdrop-blur-md rounded-xl p-3 border border-slate-700/40 pointer-events-auto shadow-lg text-[9px] font-mono text-slate-300 hidden sm:block">
                <span className="text-slate-400 block uppercase font-bold text-[8px] tracking-wider">Satellite Centroid Coordinates</span>
                <span className="block mt-0.5 text-orange-400">LAT: {selectedLgaData.coordinates[0].toFixed(4)}°N</span>
                <span className="block text-orange-400">LNG: {selectedLgaData.coordinates[1].toFixed(4)}°E</span>
              </div>

            </div>

            {/* Map canvas space */}
            <div className="relative w-full flex-1 bg-slate-950 block" style={{ minHeight: "380px" }}>
              {/* Actual Leaflet Map binding container */}
              <div id="nigeria-national-risk-map" ref={mapContainerRef} className="w-full h-full absolute inset-0 z-0" />

              {/* Map render alternative error display */}
              {mapRenderError && (
                <div className="absolute inset-0 bg-slate-950/90 z-20 flex flex-col justify-center items-center p-6 text-center space-y-4">
                  <AlertCircle className="h-10 w-10 text-red-400" />
                  <p className="text-xs text-white max-w-xs">{mapRenderError}</p>
                </div>
              )}
            </div>

            {/* LAYER BOTTON TOOLBAR SELECTOR (Highly interactive options) */}
            <div className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 p-4 shrink-0 space-y-3 z-10">
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 pb-2.5 border-b border-slate-200 dark:border-slate-800/60">
                <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider flex items-center space-x-2">
                  <Layers className="h-3.5 w-3.5 text-orange-500 animate-pulse" />
                  <span>Interactive Map Layers</span>
                </span>
                <span className="text-[9.5px] font-sans text-orange-600 dark:text-orange-400 font-medium">
                  Active Layer: <strong>{currentLayerName(activeLayer)}</strong>
                </span>
              </div>

              {/* Horizontal scrollable indicators list */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800 pr-1 select-none">
                {[
                  { id: 'all', label: 'All Layers', icon: Layers },
                  { id: 'poverty', label: 'Poverty Index', icon: Activity },
                  { id: 'food', label: 'Food Security', icon: Utensils },
                  { id: 'health', label: 'Health Risk', icon: HeartPulse },
                  { id: 'education', label: 'Education Risk', icon: GraduationCap },
                  { id: 'flood', label: 'Flood Risk', icon: CloudRain },
                  { id: 'water', label: 'Water Access', icon: Droplets },
                  { id: 'sanitation', label: 'Sanitation Risk', icon: ShieldCheck },
                  { id: 'ai', label: 'AI Risk Forecast', icon: Sparkles },
                ].map(layerInfo => {
                  const isLayerActive = activeLayer === layerInfo.id;
                  const Icon = layerInfo.icon;

                  return (
                    <button
                      key={layerInfo.id}
                      onClick={() => setActiveLayer(layerInfo.id as MapLayerType)}
                      className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-[10.5px] font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                        isLayerActive 
                          ? "bg-orange-500 text-white shadow-md border-transparent font-extrabold" 
                          : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-600 dark:text-slate-350"
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span>{layerInfo.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* DYNAMIC AI RISK FORECASTER INTEGRATIVE PANEL */}
              <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2 relative overflow-hidden shadow-xs">
                <div className="absolute right-3 top-3 text-orange-500 opacity-20">
                  <Sparkles className="h-8 w-8 animate-pulse" />
                </div>
                <div className="flex items-center space-x-2">
                  <Sparkles className="h-4 w-4 text-orange-500 dark:text-orange-400 stroke-[2.5]" />
                  <span className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-orange-500 dark:text-orange-400">AI Risk Prediction Agent</span>
                </div>
                
                <p className="text-[11.5px] text-slate-700 dark:text-gray-300 font-sans leading-relaxed">
                  "{aiWidgetDetails.forecast}"
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-[10px] border-t border-slate-200 dark:border-slate-800/40">
                  <div>
                    <span className="text-slate-550 dark:text-gray-400 block font-mono text-[9px] uppercase tracking-wider">Forecast Trend</span>
                    <strong className="text-red-500 dark:text-red-400 font-bold block mt-0.5">{aiWidgetDetails.trend}</strong>
                  </div>
                  <div>
                    <span className="text-slate-550 dark:text-gray-400 block font-mono text-[9px] uppercase tracking-wider">AI Score Output</span>
                    <strong className="text-slate-900 dark:text-white block font-bold font-mono mt-0.5">{aiWidgetDetails.score}% Severity</strong>
                  </div>
                  <div>
                    <span className="text-slate-550 dark:text-gray-400 block font-mono text-[9px] uppercase tracking-wider">Recommended Intervention</span>
                    <strong className="text-emerald-600 dark:text-emerald-400 font-semibold block mt-0.5 leading-tight">{aiWidgetDetails.intervention}</strong>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </div>

        {/* PANEL 3: RIGHT INTELLIGENCE REPORT CARD PANEL */}
        <div className={`${isLocalUser ? "lg:col-span-4" : "lg:col-span-3"} flex flex-col space-y-4`}>
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200/60 dark:border-slate-800 p-5 shadow-xs space-y-5 flex-1 flex flex-col">
            
            {/* LGA TITLE REMARKS */}
            <div className="border-b dark:border-slate-805 pb-3">
              <span className="text-[9px] font-bold font-mono text-slate-400 block uppercase tracking-wider">Analytical Intelligence summary</span>
              <h3 className="font-sans font-black text-slate-950 dark:text-white text-base mt-1 flex items-center space-x-1.5">
                <MapPin className="h-4.5 w-4.5 text-orange-500 shrink-0" />
                <span>{selectedLgaData.name} Index</span>
              </h3>
              <p className="text-[10.5px] text-slate-400 font-medium font-mono">{selectedLgaData.state}, Federal Republic of Nigeria</p>
            </div>

            {/* LGA DEMOGRAPHIC DETAILS CARD */}
            <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/80 p-3.5 rounded-xl space-y-2.5">
              <span className="text-[8px] font-bold font-mono text-gray-400 uppercase tracking-wider block">Demographics Indicator Base</span>
              <div className="grid grid-cols-2 gap-3 text-xs leading-normal">
                <div className="space-y-0.5">
                  <span className="text-gray-400 block text-[10px]">Population Count</span>
                  <strong className="text-slate-800 dark:text-white font-mono font-bold text-sm">
                    {selectedLgaData.population.toLocaleString()}
                  </strong>
                </div>
                <div className="space-y-0.5">
                  <span className="text-gray-400 block text-[10px]">Households</span>
                  <strong className="text-slate-800 dark:text-white font-mono font-bold text-sm">
                    {selectedLgaData.households.toLocaleString()}
                  </strong>
                </div>
                <div className="space-y-0.5">
                  <span className="text-gray-400 block text-[10px]">Poverty Index</span>
                  <strong className="text-slate-800 dark:text-white font-mono font-bold text-sm text-red-500">
                    {selectedLgaData.povertyIndex}%
                  </strong>
                </div>
                <div className="space-y-0.5">
                  <span className="text-gray-400 block text-[10px]">Composite Risk</span>
                  <strong className="text-slate-800 dark:text-white font-mono font-bold text-sm text-orange-500">
                    {selectedLgaData.overallScore}%
                  </strong>
                </div>
              </div>
            </div>

            {/* SECTORAL DEPRIVATION INDICATORS SCORECARD PROGRESS LIST */}
            <div className="space-y-3.5 flex-1 overflow-y-auto max-h-[280px] pr-1">
              <span className="text-[8px] font-bold font-mono text-gray-400 uppercase tracking-wider block">Sectoral Risk Breakdown</span>

              {/* Food security progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="font-semibold text-slate-800 dark:text-gray-300 flex items-center space-x-1.5">
                    <Utensils className="h-3 w-3 text-slate-400" />
                    <span>Food security Risk</span>
                  </span>
                  <span className="font-mono font-bold" style={{ color: getColorForValue(selectedLgaData.foodInsecurity) }}>
                    {selectedLgaData.foodInsecurity}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500" 
                    style={{ 
                      width: `${selectedLgaData.foodInsecurity}%`,
                      backgroundColor: getColorForValue(selectedLgaData.foodInsecurity) 
                    }}
                  />
                </div>
              </div>

              {/* Health Risk progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="font-semibold text-slate-800 dark:text-gray-300 flex items-center space-x-1.5">
                    <HeartPulse className="h-3 w-3 text-slate-400" />
                    <span>Health Risk Gap</span>
                  </span>
                  <span className="font-mono font-bold" style={{ color: getColorForValue(selectedLgaData.healthDeficit) }}>
                    {selectedLgaData.healthDeficit}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500" 
                    style={{ 
                      width: `${selectedLgaData.healthDeficit}%`,
                      backgroundColor: getColorForValue(selectedLgaData.healthDeficit) 
                    }}
                  />
                </div>
              </div>

              {/* Education progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="font-semibold text-slate-800 dark:text-gray-300 flex items-center space-x-1.5">
                    <GraduationCap className="h-3 w-3 text-slate-400" />
                    <span>Education Risk</span>
                  </span>
                  <span className="font-mono font-bold" style={{ color: getColorForValue(selectedLgaData.educationDisruption) }}>
                    {selectedLgaData.educationDisruption}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500" 
                    style={{ 
                      width: `${selectedLgaData.educationDisruption}%`,
                      backgroundColor: getColorForValue(selectedLgaData.educationDisruption) 
                    }}
                  />
                </div>
              </div>

              {/* Water access progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="font-semibold text-slate-800 dark:text-gray-300 flex items-center space-x-1.5">
                    <Droplets className="h-3 w-3 text-slate-400" />
                    <span>Water Scarcity Risk</span>
                  </span>
                  <span className="font-mono font-bold" style={{ color: getColorForValue(selectedLgaData.waterScarcity) }}>
                    {selectedLgaData.waterScarcity}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-300" 
                    style={{ 
                      width: `${selectedLgaData.waterScarcity}%`,
                      backgroundColor: getColorForValue(selectedLgaData.waterScarcity) 
                    }}
                  />
                </div>
              </div>

              {/* Sanitation Risk progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="font-semibold text-slate-800 dark:text-gray-300 flex items-center space-x-1.5">
                    <ShieldCheck className="h-3 w-3 text-slate-400" />
                    <span>Sanitation Risk score</span>
                  </span>
                  <span className="font-mono font-bold" style={{ color: getColorForValue(selectedLgaData.sanitationRisk) }}>
                    {selectedLgaData.sanitationRisk}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-300" 
                    style={{ 
                      width: `${selectedLgaData.sanitationRisk}%`,
                      backgroundColor: getColorForValue(selectedLgaData.sanitationRisk) 
                    }}
                  />
                </div>
              </div>

            </div>

            {/* ACTIVE INTEGRATED ALERTS FEED BOX */}
            <div className="border-t dark:border-slate-800 pt-4 space-y-3 shrink-0">
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-bold font-mono uppercase tracking-wider text-gray-400">
                  Active Alerts & early indicators
                </h4>
                <span className="bg-orange-500/10 text-orange-500 text-[8px] font-mono font-extrabold uppercase px-1.5 py-0.5 rounded border border-orange-500/25">
                  {contextualAlerts.length} Warnings
                </span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {contextualAlerts.length > 0 ? (
                  contextualAlerts.map((alert, idx) => {
                    const isCrit = alert.severity === "Critical";
                    return (
                      <div 
                        key={idx} 
                        className={`p-2.5 border rounded-xl space-y-1 transition text-left ${
                          isCrit 
                            ? "bg-red-500/5 border-red-500/20" 
                            : "bg-slate-50 border-slate-100 dark:bg-slate-950 dark:border-slate-800"
                        }`}
                      >
                        <div className="flex justify-between items-center gap-1.5">
                          <span className="font-bold text-slate-900 dark:text-gray-200 text-[10px] truncate">{alert.type}</span>
                          <span className={`text-[8px] uppercase tracking-wider font-mono font-extrabold px-1.5 py-0.5 rounded leading-none shrink-0 ${
                            isCrit ? "bg-red-500/10 text-red-500 border border-red-500/20" : "bg-orange-500/10 text-orange-500 border border-orange-500/20"
                          }`}>
                            {alert.severity}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-[8.5px] text-gray-400 pt-0.5 font-mono">
                          <span className="truncate">Node: {alert.location}</span>
                          <span>{alert.time}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                    <HelpCircle className="h-5 w-5 text-slate-350 mx-auto mb-1.5" />
                    <p className="text-[9.5px] text-slate-400">Dynamic system registers fully stable at this node.</p>
                  </div>
                )}
              </div>

            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
