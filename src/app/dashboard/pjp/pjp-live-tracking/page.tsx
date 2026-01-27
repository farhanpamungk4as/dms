'use client';

import { useState, useEffect, useRef } from 'react';
import { Button, Select, Card, Spin, message, Drawer, List, Avatar, Tag, Tooltip, Skeleton, DatePicker } from 'antd';
import { 
  LeftOutlined, 
  EnvironmentOutlined, 
  UserOutlined,
  ExpandOutlined,
  PlayCircleOutlined,
  StopOutlined,
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  CalendarOutlined
} from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';
import API_CONFIG from '@/lib/config/api-config';

const { Option } = Select;

declare global {
  interface Window {
    google: any;
  }
}

interface User {
  id: number;
  full_name: string;
  code: string;
  branch_name: string;
  role: string;
}

interface PJPStop {
  id: number;
  customer_id: number;
  customer_name: string;
  customer_code?: string;
  latitude: string;
  longitude: string;
  customer_address?: string;
  status: string;
  color: string;
  check_in_time: string | null;
  check_out_time: string | null;
  pjp_stop_type: string;
  address: string;
}

interface LiveTrackingData {
  id: number;
  code: string;
  branch_details: {
    id: number;
    name: string;
    territory: string;
  };
  salesman_details: {
    id: number;
    name: string;
    sales_code: string;
    full_name: string;
  };
  posting_date: string;
  pjp_type: string;
  stops: PJPStop[];
  lines: Array<{
    from_stop_id: number;
    to_stop_id: number;
    color: string;
  }>;
}

const MAP_TYPES = [
  { name: 'Roadmap', type: 'roadmap', icon: '🗺️' },
  { name: 'Satellite', type: 'satellite', icon: '🛰️' },
  { name: 'Hybrid', type: 'hybrid', icon: '🌍' },
  { name: 'Terrain', type: 'terrain', icon: '🏔️' }
];

const getMarkerColor = (color: string, status: string): string => {
  if (color === 'red' || status === 'not_visited') {
    return '#ef4444';
  } else if (color === 'green' || status === 'visited') {
    return '#10b981';
  } else if (color === 'blue') {
    return '#3b82f6';
  } else if (color === 'yellow') {
    return '#f59e0b';
  }
  return '#667eea';
};

export default function PJPLiveTrackingPage() {
  const router = useRouter();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const polylinesRef = useRef<any[]>([]);
  
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [trackingData, setTrackingData] = useState<LiveTrackingData | null>(null);
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs>(dayjs());
  const [loading, setLoading] = useState(true);
  const [mapLoading, setMapLoading] = useState(true);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<PJPStop | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentMapType, setCurrentMapType] = useState(0);
  const animationIndexRef = useRef(0);
  const infoWindowsRef = useRef<any[]>([]);

  useEffect(() => {
    const loadGoogleMaps = () => {
      if (window.google && window.google.maps) {
        initializeMap();
        return;
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=AIzaSyAiztnO2LF7V1061-lmIQNByOJkjzMwHzQ&libraries=places,geometry`;
      script.async = true;
      script.defer = true;
      script.onload = initializeMap;
      script.onerror = () => {
        console.error('Failed to load Google Maps');
        message.error('Failed to load Google Maps');
        setMapLoading(false);
      };
      document.head.appendChild(script);
    };

    const initializeMap = () => {
      if (!mapContainer.current) return;

      const googleMap = new window.google.maps.Map(mapContainer.current, {
        center: { lat: -6.2088, lng: 106.8456 },
        zoom: 11,
        mapTypeId: 'roadmap',
        mapTypeControl: true,
        streetViewControl: true,
        fullscreenControl: true,
        zoomControl: true,
        styles: [
          {
            featureType: "poi",
            elementType: "labels",
            stylers: [{ visibility: "on" }]
          }
        ]
      });

      map.current = googleMap;
      setMapLoading(false);
    };

    loadGoogleMaps();

    return () => {
      clearMarkers();
    };
  }, []);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedUser && selectedDate) {
      fetchLiveTracking();
    }
  }, [selectedUser, selectedDate]);

  useEffect(() => {
    if (trackingData && map.current) {
      displayTrackingOnMap(trackingData);
    }
  }, [trackingData]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/api/v1/users');
      
      if (response.data.data && response.data.data.length > 0) {
        setUsers(response.data.data);
        setSelectedUser(response.data.data[0]);
      } else {
        message.info('No users available');
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      message.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const fetchLiveTracking = async () => {
    if (!selectedUser || !selectedDate) return;
    
    try {
      setLoading(true);
      const formattedDate = selectedDate.format('YYYY-MM-DD');
      const url = `/api/v1/permanent-journey-plans/live-tracking?salesman_id=${selectedUser.id}&date=${formattedDate}`;
      
      const response = await apiClient.get(url);
      
      if (response.data.data) {
        setTrackingData(response.data.data);
      } else {
        setTrackingData(null);
        clearMarkers();
        message.info('No tracking data available for selected salesman and date');
      }
    } catch (error) {
      console.error('Error fetching live tracking:', error);
      message.error('Failed to fetch live tracking data');
      setTrackingData(null);
      clearMarkers();
    } finally {
      setLoading(false);
    }
  };

  const handleUserSelect = (userId: string) => {
    const selected = users.find(user => user.id.toString() === userId);
    if (selected) {
      setSelectedUser(selected);
    }
  };

  const clearMarkers = () => {
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];
    
    polylinesRef.current.forEach(polyline => polyline.setMap(null));
    polylinesRef.current = [];
    
    infoWindowsRef.current.forEach(infoWindow => infoWindow.close());
    infoWindowsRef.current = [];
  };

  const displayTrackingOnMap = (data: LiveTrackingData) => {
    if (!map.current || !window.google) return;

    clearMarkers();

    const validStops: Array<{coords: {lat: number, lng: number}, stop: PJPStop}> = [];
    const bounds = new window.google.maps.LatLngBounds();
    
    let markerNumber = 0;
    
    data.stops.forEach((stop) => {
      if (!stop.latitude || !stop.longitude) return;
      
      const lat = parseFloat(stop.latitude);
      const lng = parseFloat(stop.longitude);
      
      if (isNaN(lat) || isNaN(lng)) return;
      if (lat === 0 || lng === 0) return;
      if (lat < -11 || lat > 6) return;
      if (lng < 95 || lng > 141) return;

      markerNumber++;
      const position = { lat, lng };
      validStops.push({coords: position, stop});
      bounds.extend(position);

      const markerColor = getMarkerColor(stop.color, stop.status);
      
      const markerIcon = {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 20,
        fillColor: markerColor,
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 3,
      };

      const marker = new window.google.maps.Marker({
        position: position,
        map: map.current,
        title: stop.customer_name,
        icon: markerIcon,
        label: {
          text: markerNumber.toString(),
          color: '#ffffff',
          fontSize: '14px',
          fontWeight: 'bold'
        },
        animation: window.google.maps.Animation.DROP
      });

      const infoWindowContent = `
        <div style="padding: 15px; min-width: 250px;">
          <h3 style="margin: 0 0 10px 0; color: #2d3748; font-size: 16px; font-weight: 700;">
            ${stop.customer_name}
          </h3>
          <div style="display: inline-block; padding: 3px 10px; background: ${stop.status === 'visited' ? '#d1fae5' : '#fee2e2'}; color: ${stop.status === 'visited' ? '#065f46' : '#991b1b'}; border-radius: 8px; font-size: 12px; font-weight: 600; margin-bottom: 10px;">
            ${stop.status === 'visited' ? '✓ Visited' : '○ Not Visited'}
          </div>
          <div style="font-size: 13px; color: #4a5568; line-height: 1.6;">
            <p style="margin: 5px 0;">
              <strong>Type:</strong> ${stop.pjp_stop_type}
            </p>
            <p style="margin: 5px 0;">
              <strong>Type:</strong> ${stop.address}
            </p>
            ${stop.customer_code ? `
              <p style="margin: 5px 0;">
                <strong>Code:</strong> ${stop.customer_code}
              </p>
            ` : ''}
            ${stop.customer_address ? `
              <p style="margin: 5px 0;">
                <strong>Address:</strong> ${stop.customer_address}
              </p>
            ` : ''}
            ${stop.check_in_time ? `
              <p style="margin: 5px 0;">
                <strong>Check-in:</strong> ${stop.check_in_time}
              </p>
            ` : ''}
            ${stop.check_out_time ? `
              <p style="margin: 5px 0;">
                <strong>Check-out:</strong> ${stop.check_out_time}
              </p>
            ` : ''}
          </div>
        </div>
      `;

      const infoWindow = new window.google.maps.InfoWindow({
        content: infoWindowContent
      });

      marker.addListener('click', () => {
        infoWindowsRef.current.forEach(iw => iw.close());
        infoWindow.open(map.current, marker);
        setSelectedCustomer(stop);
      });

      markersRef.current.push(marker);
      infoWindowsRef.current.push(infoWindow);
    });

    if (validStops.length > 1) {
      drawSequentialRoutes(validStops);
    }

    if (validStops.length > 0) {
      map.current.fitBounds(bounds, { 
        padding: drawerVisible ? { top: 50, bottom: 50, left: 50, right: 400 } : 100
      });
    }
  };

  const drawSequentialRoutes = async (stops: Array<{coords: {lat: number, lng: number}, stop: PJPStop}>) => {
  if (!map.current || !window.google) return;

  const directionsService = new window.google.maps.DirectionsService();
  
  // Clear existing polylines first
  polylinesRef.current.forEach(polyline => polyline.setMap(null));
  polylinesRef.current = [];

  // Process routes sequentially with a small delay to avoid API rate limits
  for (let i = 0; i < stops.length - 1; i++) {
    const origin = stops[i].coords;
    const destination = stops[i + 1].coords;
    
    try {
      const result = await new Promise<any>((resolve, reject) => {
        directionsService.route(
          {
            origin: origin,
            destination: destination,
            travelMode: window.google.maps.TravelMode.DRIVING,
            optimizeWaypoints: false,
            avoidTolls: false,
            avoidHighways: false
          },
          (response : any, status: any) => {
            if (status === 'OK') {
              resolve(response);
            } else {
              console.warn(`Directions request failed for segment ${i} -> ${i+1}: ${status}`);
              reject(status);
            }
          }
        );
      });

      // Draw the route
      const route = result.routes[0];
      const polyline = new window.google.maps.Polyline({
        path: route.overview_path,
        geodesic: true,
        strokeColor: '#764ba2',
        strokeOpacity: 0.8,
        strokeWeight: 5,
        map: map.current,
        icons: [{
          icon: {
            path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
            scale: 3,
            strokeColor: '#764ba2',
            fillColor: '#764ba2',
            fillOpacity: 1
          },
          offset: '50%',
          repeat: '100px'
        }]
      });

      polylinesRef.current.push(polyline);

      // Optional: Log distance and duration
      const leg = route.legs[0];
      console.log(`Route ${i+1}: ${leg.distance.text} - ${leg.duration.text}`);
      
      // Small delay to avoid hitting API rate limits
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      console.error(`Error drawing route segment ${i} -> ${i+1}:`, error);
      
      // Fallback to straight line if Directions API fails
      const path = [origin, destination];
      const polyline = new window.google.maps.Polyline({
        path: path,
        geodesic: true,
        strokeColor: '#ef4444',
        strokeOpacity: 0.5,
        strokeWeight: 3,
        strokeStyle: 'dashed',
        map: map.current
      });
      polylinesRef.current.push(polyline);
    }
  }
};

  const changeMapType = () => {
    if (!map.current) return;
    
    const nextIndex = (currentMapType + 1) % MAP_TYPES.length;
    setCurrentMapType(nextIndex);
    
    map.current.setMapTypeId(MAP_TYPES[nextIndex].type);
    
    message.info(`Map type changed to ${MAP_TYPES[nextIndex].name}`);
  };

  const fitAllMarkers = () => {
    if (!map.current || markersRef.current.length === 0 || !window.google) return;

    const bounds = new window.google.maps.LatLngBounds();
    markersRef.current.forEach(marker => {
      bounds.extend(marker.getPosition());
    });

    map.current.fitBounds(bounds, { 
      padding: drawerVisible ? { top: 50, bottom: 50, left: 50, right: 400 } : 100
    });
  };

  const animateRoute = () => {
    if (!map.current || markersRef.current.length === 0) return;

    if (isAnimating) {
      setIsAnimating(false);
      return;
    }

    setIsAnimating(true);
    animationIndexRef.current = 0;

    const animateToNext = () => {
      if (!isAnimating || animationIndexRef.current >= markersRef.current.length) {
        setIsAnimating(false);
        return;
      }

      const marker = markersRef.current[animationIndexRef.current];
      const position = marker.getPosition();

      map.current.panTo(position);
      map.current.setZoom(17);

      infoWindowsRef.current.forEach(iw => iw.close());
      infoWindowsRef.current[animationIndexRef.current].open(map.current, marker);

      animationIndexRef.current++;
      setTimeout(animateToNext, 3000);
    };

    animateToNext();
  };

  return (
    <div style={{ backgroundColor: '#F5EFE6' }} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          <div className="flex items-center justify-between mb-6">
            <Button 
              type="text" 
              icon={<LeftOutlined />}
              className="flex items-center text-gray-600 hover:text-gray-800"
              style={{ fontSize: '14px' }}
              onClick={() => router.push('/dashboard')}
            >
              Back
            </Button>

            <div className="flex gap-3">
              <DatePicker
                style={{ width: 240, height: 44 }}
                format="DD/MM/YYYY"
                placeholder="Select Date"
                value={selectedDate}
                onChange={(date) => date && setSelectedDate(date)}
                suffixIcon={<CalendarOutlined style={{ fontSize: '16px' }} />}
                className="text-base"
              />

              <Select
                showSearch
                placeholder="Select Salesman"
                style={{ width: 360, height: 44 }}
                onChange={handleUserSelect}
                loading={loading}
                value={selectedUser?.id.toString()}
                size="large"
                filterOption={(input, option) => {
                  const label = option?.children?.toString().toLowerCase() || '';
                  return label.includes(input.toLowerCase());
                }}
              >
                {users.map(user => (
                  <Option key={user.id} value={user.id.toString()}>
                    {user.full_name} - {user.code}
                  </Option>
                ))}
              </Select>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              {[...Array(4)].map((_, i) => (
                <Card key={i} className="shadow-sm">
                  <Skeleton active paragraph={{ rows: 1 }} />
                </Card>
              ))}
            </div>
          ) : trackingData ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <Card className="shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Total Stops</p>
                    <p className="text-2xl font-bold text-gray-800">
                      {trackingData.stops.length}
                    </p>
                  </div>
                  <div className="text-3xl" style={{ 
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent' 
                  }}>
                    <EnvironmentOutlined />
                  </div>
                </div>
              </Card>
              
              <Card className="shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Visited</p>
                    <p className="text-2xl font-bold text-green-600">
                      {trackingData.stops.filter(s => s.status === 'visited').length}
                    </p>
                  </div>
                  <div className="text-3xl text-green-500">
                    ✓
                  </div>
                </div>
              </Card>
              
              <Card className="shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Not Visited</p>
                    <p className="text-2xl font-bold text-red-600">
                      {trackingData.stops.filter(s => s.status === 'not_visited').length}
                    </p>
                  </div>
                  <div className="text-3xl text-red-500">
                    ○
                  </div>
                </div>
              </Card>
              
              <Card className="shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">With GPS</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {trackingData.stops.filter(s => {
                        const lat = parseFloat(s.latitude);
                        const lng = parseFloat(s.longitude);
                        return !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0;
                      }).length}
                    </p>
                  </div>
                  <div className="text-3xl text-blue-500">
                    📍
                  </div>
                </div>
              </Card>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              {[
                { title: 'Total Stops', icon: <EnvironmentOutlined />, color: 'purple' },
                { title: 'Visited', icon: '✓', color: 'green' },
                { title: 'Not Visited', icon: '○', color: 'red' },
                { title: 'With GPS', icon: '📍', color: 'blue' }
              ].map((item, i) => (
                <Card key={i} className="shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-500 text-sm">{item.title}</p>
                      <p className="text-2xl font-bold text-gray-300">-</p>
                      <p className="text-xs text-gray-400 mt-1">Select salesman & date</p>
                    </div>
                    <div className="text-3xl text-gray-300">
                      {item.icon}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4 relative" style={{ height: 'calc(100vh - 380px)' }}>
            <div className="absolute top-4 right-4 z-10 bg-white rounded-lg shadow-lg p-3 border border-gray-200" style={{ minWidth: '200px' }}>
              <div className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                <span>🗺️</span> Map Legend
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: '#ef4444' }}></div>
                  <span className="text-xs text-gray-700">Not Visited</span>
                </div>
                <div className="flex items-center gap-2">
                  <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: '#e1db15ff' }}></div>
                  <span className="text-xs text-gray-700">Visited No Order</span>
                </div>
                <div className="flex items-center gap-2">
                  <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: '#10b981' }}></div>
                  <span className="text-xs text-gray-700">Visited</span>
                </div>
                <div className="flex items-center gap-2">
                  <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: '#3b82f6' }}></div>
                  <span className="text-xs text-gray-700">In Progress</span>
                </div>
                <div className="flex items-center gap-2">
                  <div style={{ width: '24px', height: '2px', background: '#764ba2' }}></div>
                  <span className="text-xs text-gray-700">Route Path</span>
                </div>
              </div>
            </div>
            
            <div className="relative h-full">
              <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
                <Tooltip title="Customer List" placement="right">
                  <Button
                    icon={drawerVisible ? <MenuFoldOutlined /> : <MenuUnfoldOutlined />}
                    onClick={() => setDrawerVisible(!drawerVisible)}
                    className="bg-white shadow-md hover:shadow-lg transition-all"
                    size="large"
                    type={drawerVisible ? "primary" : "default"}
                  />
                </Tooltip>
                
                <Tooltip title="Fit All Markers" placement="right">
                  <Button
                    icon={<ExpandOutlined />}
                    onClick={fitAllMarkers}
                    className="bg-white shadow-md hover:shadow-lg transition-all"
                    size="large"
                  />
                </Tooltip>
                
                <Tooltip title={isAnimating ? "Stop Animation" : "Animate Route"} placement="right">
                  <Button
                    icon={isAnimating ? <StopOutlined /> : <PlayCircleOutlined />}
                    onClick={animateRoute}
                    className="bg-white shadow-md hover:shadow-lg transition-all"
                    size="large"
                    type={isAnimating ? "primary" : "default"}
                  />
                </Tooltip>
                
                <Tooltip title={`Map Type: ${MAP_TYPES[currentMapType].name}`} placement="right">
                  <Button
                    onClick={changeMapType}
                    className="bg-white shadow-md hover:shadow-lg transition-all"
                    size="large"
                  >
                    <span>{MAP_TYPES[currentMapType].icon}</span>
                  </Button>
                </Tooltip>
              </div>

              {mapLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg z-20">
                  <div className="text-center">
                    <Spin size="large" />
                    <div className="mt-4">
                      <p className="text-lg font-semibold text-gray-700">Loading Map...</p>
                      <p className="text-sm text-gray-500 mt-2">Preparing your journey visualization</p>
                    </div>
                    <div className="mt-6 flex justify-center gap-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={mapContainer} className="w-full h-full rounded-lg" />
            </div>
          </div>

          <Drawer
            title={
              <div className="flex items-center justify-between">
                <span className="font-semibold">Live Tracking - {trackingData?.code}</span>
                <Tag color="purple">{trackingData?.pjp_type}</Tag>
              </div>
            }
            placement="right"
            onClose={() => setDrawerVisible(false)}
            open={drawerVisible}
            width={400}
            bodyStyle={{ padding: '0 16px 16px' }}
          >
            {trackingData && (
              <div>
                <Card 
                  className="mb-4 text-white"
                  style={{ 
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    border: 'none'
                  }}
                >
                  <div className="flex items-center gap-3">
                    <Avatar 
                      size={50} 
                      icon={<UserOutlined />}
                      style={{ 
                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        color: 'white'
                      }}
                    />
                    <div className="flex-1">
                      <p className="text-sm opacity-90 mb-1">Salesman</p>
                      <p className="text-xl font-bold">{trackingData.salesman_details.full_name}</p>
                      <div className="flex gap-2 mt-2 flex-wrap">
                        <Tag color="purple" style={{ margin: 0 }}>
                          {trackingData.salesman_details.sales_code}
                        </Tag>
                        <Tag color="cyan" style={{ margin: 0 }}>
                          {trackingData.branch_details.name}
                        </Tag>
                        <Tag color="green" style={{ margin: 0 }}>
                          {dayjs(trackingData.posting_date).format('DD/MM/YYYY')}
                        </Tag>
                      </div>
                    </div>
                  </div>
                </Card>

                <div className="mb-3 flex justify-between items-center">
                  <span className="text-sm text-gray-500">
                    Total: {trackingData.stops.length} customers
                  </span>
                  <span className="text-sm text-gray-500">
                    With location: {trackingData.stops.filter(s => {
                      const lat = parseFloat(s.latitude);
                      const lng = parseFloat(s.longitude);
                      return !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0;
                    }).length}
                  </span>
                </div>

                <List
                  itemLayout="horizontal"
                  dataSource={trackingData.stops}
                  renderItem={(item, index) => {
                    const lat = parseFloat(item.latitude);
                    const lng = parseFloat(item.longitude);
                    const hasValidCoords = !isNaN(lat) && !isNaN(lng) && 
                                          lat !== 0 && lng !== 0 &&
                                          lat >= -11 && lat <= 6 && 
                                          lng >= 95 && lng <= 141;
                    const isSelected = selectedCustomer?.id === item.id;
                    const markerColor = getMarkerColor(item.color, item.status);
                    
                    let markerNumber = 0;
                    for (let i = 0; i <= index; i++) {
                      const stop = trackingData.stops[i];
                      const sLat = parseFloat(stop.latitude);
                      const sLng = parseFloat(stop.longitude);
                      if (!isNaN(sLat) && !isNaN(sLng) && sLat !== 0 && sLng !== 0 && 
                        sLat >= -11 && sLat <= 6 && 
                        sLng >= 95 && sLng <= 141) {
                        markerNumber++;
                      }
                    }

                    return (
                      <List.Item
                        key={item.id}
                        className={`cursor-pointer transition-all ${isSelected ? 'bg-purple-50 border-l-4 border-purple-500' : 'hover:bg-gray-50'}`}
                        style={{ padding: '12px' }}
                        onClick={() => {
                          if (hasValidCoords && map.current) {
                            map.current.panTo({ lat, lng });
                            map.current.setZoom(17);
                            
                            const markerIndex = markersRef.current.findIndex(m => {
                              const pos = m.getPosition();
                              return Math.abs(pos.lat() - lat) < 0.0001 && 
                                     Math.abs(pos.lng() - lng) < 0.0001;
                            });
                            
                            if (markerIndex !== -1) {
                              infoWindowsRef.current.forEach(iw => iw.close());
                              infoWindowsRef.current[markerIndex].open(map.current, markersRef.current[markerIndex]);
                            }
                            
                            setSelectedCustomer(item);
                          }
                        }}
                      >
                        <List.Item.Meta
                          avatar={
                            <div className="relative">
                              {hasValidCoords ? (
                                <div 
                                  className="flex items-center justify-center text-white font-bold"
                                  style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '50%',
                                    backgroundColor: markerColor,
                                    border: '3px solid white',
                                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                  }}
                                >
                                  {markerNumber}
                                </div>
                              ) : (
                                <Avatar 
                                  size={40} 
                                  icon={<EnvironmentOutlined />}
                                  style={{ backgroundColor: '#d1d5db' }}
                                />
                              )}
                            </div>
                          }
                          title={
                            <div>
                              <div className="font-medium text-gray-800">
                                {item.customer_name}
                              </div>
                              {item.customer_code && (
                                <div className="text-xs text-gray-500 mt-1">
                                  {item.customer_code}
                                </div>
                              )}
                            </div>
                          }
                          description={
                            <div className="mt-2 space-y-1">
                              <div className="flex gap-2 flex-wrap">
                                <Tag 
                                  color={item.status === 'visited' ? 'green' : 'red'}
                                  style={{ margin: 0, fontSize: '11px' }}
                                >
                                  {item.status === 'visited' ? '✓ Visited' : '○ Not Visited'}
                                </Tag>
                                <Tag color="blue" style={{ margin: 0, fontSize: '11px' }}>
                                  {item.pjp_stop_type}
                                </Tag>
                                {!hasValidCoords && (
                                  <Tag color="orange" style={{ margin: 0, fontSize: '11px' }}>
                                    No GPS
                                  </Tag>
                                )}
                              </div>
                              {item.check_in_time && (
                                <div className="text-xs text-gray-600 mt-2">
                                  <span className="font-medium">Check-in:</span> {item.check_in_time}
                                </div>
                              )}
                              {item.check_out_time && (
                                <div className="text-xs text-gray-600">
                                  <span className="font-medium">Check-out:</span> {item.check_out_time}
                                </div>
                              )}
                            </div>
                          }
                        />
                      </List.Item>
                    );
                  }}
                />
              </div>
            )}
          </Drawer>
        </main>
      </div>
    </div>
  );
}