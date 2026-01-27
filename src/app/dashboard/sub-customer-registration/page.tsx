'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, DatePicker, Tag } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface OrderDetail {
  id: number;
  sub_customer_registration_id: number;
  item_id: number;
  qty_lvl_3: number;
  conv_lvl_3: number;
  uom_lvl_3: string;
  qty_lvl_2: number;
  conv_lvl_2: number;
  uom_lvl_2: string;
  qty_lvl_1: number;
  conv_lvl_1: number;
  uom_lvl_1: string;
  qty: number;
  stock_uom: number;
  price_list_rate: number;
  price_after_discount: number;
  amount: number;
  discount_percentage: number;
  discount_amount: number;
  is_free_item: boolean;
  item_code: string;
  item_name: string;
  stock_uom_name: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
}

interface SubCustomerRegistration {
  id: number;
  status: string;
  name: string;
  owner_name: string;
  phone: string;
  customer_address: string;
  main_customer_id: number;
  customer_main_channel: string;
  disabled: boolean;
  is_frozen: boolean;
  branch_id: number | null;
  categories_id: number | null;
  latitude: string;
  longitude: string;
  terms_of_payment_id: number | null;
  is_blocked: boolean;
  nik: string;
  npwp: string;
  npwp_name: string;
  npwp_address: string;
  image_store: string | null;
  image_ktp: string | null;
  image_npwp: string | null;
  country: string | null;
  province: string | null;
  city: string | null;
  district: string | null;
  sub_district: string | null;
  zip_code: string | null;
  registration_customer_id: string;
  registered_customer_id: string | null;
  customer_id: number | null;
  registration_date: string | null;
  ktp_customer: string | null;
  store_image: string | null;
  order_details: OrderDetail[];
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
}

interface ApiResponse {
  code: number;
  data: SubCustomerRegistration[];
  message: string;
  status: string;
}

export default function SubCustomerRegistrationListPage() {
  const router = useRouter();
  const [registrations, setRegistrations] = useState<SubCustomerRegistration[]>([]);
  const [filteredRegistrations, setFilteredRegistrations] = useState<SubCustomerRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [channelFilter, setChannelFilter] = useState<string>('');
  const [mainCustomerIdFilter, setMainCustomerIdFilter] = useState<string>('');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [registrationToDelete, setRegistrationToDelete] = useState<SubCustomerRegistration | null>(null);

  // Get unique channels for filter options
  const uniqueChannels = registrations.reduce((acc: string[], registration) => {
    if (registration.customer_main_channel && !acc.includes(registration.customer_main_channel)) {
      acc.push(registration.customer_main_channel);
    }
    return acc;
  }, []).sort();

  const handleEditRegistration = (registrationId: number) => {
    console.log('Edit registration clicked, navigating to:', `/dashboard/sub-customer/sub-customer-list/edit-sub-customer/${registrationId}`);
    router.push(`/dashboard/sub-customer-registration/edit-sub-customer-registration/${registrationId}`);
  };

  const handleDeleteRegistration = (registration: SubCustomerRegistration) => {
    console.log('Delete button clicked for registration:', registration);
    setRegistrationToDelete(registration);
    setDeleteModalVisible(true);
  };

  const fetchRegistrations = async () => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams();
      
      if (mainCustomerIdFilter && mainCustomerIdFilter !== '') {
        params.append('main_customer_id', mainCustomerIdFilter);
      }
      
      if (statusFilter && statusFilter !== 'All Status' && statusFilter !== '') {
        params.append('status', statusFilter);
      }
      
      const queryString = params.toString();
      const endpoint = queryString 
        ? `/api/v1/sub-customer-registrations?${queryString}`
        : '/api/v1/sub-customer-registrations';
      
      const response = await apiClient.get<ApiResponse>(endpoint);
      
      if (response.data.data.length > 0) {
        setRegistrations(response.data.data);
        setFilteredRegistrations(response.data.data);
      } else {
        setRegistrations([]);
        setFilteredRegistrations([]);
      }
    } catch (error) {
      console.error('Error fetching sub customer registrations:', error);
      setRegistrations([]);
      setFilteredRegistrations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, [mainCustomerIdFilter, statusFilter]); // Refetch when API filters change

  useEffect(() => {
    let filtered = registrations.filter(registration =>
      (registration.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (registration.owner_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (registration.registration_customer_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (registration.phone || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Apply channel filter (client-side since not available in API)
    if (channelFilter && channelFilter !== 'All Channels') {
      filtered = filtered.filter(registration => 
        registration.customer_main_channel === channelFilter
      );
    }

    // Apply date range filter (client-side)
    if (dateRange && dateRange[0] && dateRange[1]) {
      filtered = filtered.filter(registration => {
        const registrationDate = dayjs(registration.created_at);
        return registrationDate.isAfter(dateRange[0]?.subtract(1, 'day')) && 
               registrationDate.isBefore(dateRange[1]?.add(1, 'day'));
      });
    }

    setFilteredRegistrations(filtered);
  }, [searchTerm, registrations, channelFilter, dateRange]); // Removed statusFilter as it's now handled by API

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return '#faad14'; // orange
      case 'approved':
        return '#52c41a'; // green
      case 'rejected':
        return '#f5222d'; // red
      default:
        return '#d9d9d9'; // gray
    }
  };

  const columns = [
    {
      title: 'Registration ID',
      dataIndex: 'registration_customer_id',
      key: 'registration_customer_id',
      width: '20%',
      render: (registration_customer_id: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {registration_customer_id}
        </span>
      ),
    },
    {
      title: 'Store Name',
      dataIndex: 'name',
      key: 'name',
      width: '18%',
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{name}</span>
      ),
    },
    {
      title: 'Owner Name',
      dataIndex: 'owner_name',
      key: 'owner_name',
      width: '15%',
      render: (owner_name: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {owner_name}
        </span>
      ),
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
      width: '12%',
      render: (phone: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {phone}
        </span>
      ),
    },
    {
      title: 'Channel',
      dataIndex: 'customer_main_channel',
      key: 'customer_main_channel',
      width: '10%',
      render: (channel: string) => (
        <span style={{ color: '#374151', fontSize: '14px', textTransform: 'capitalize' }}>
          {channel}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: '10%',
      render: (status: string) => (
        <Tag
          color={getStatusColor(status)}
          style={{ 
            textTransform: 'capitalize',
            fontWeight: '500',
            fontSize: '12px'
          }}
        >
          {status}
        </Tag>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'created_at',
      key: 'created_at',
      width: '10%',
      render: (created_at: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {created_at ? dayjs(created_at).format('DD/MM/YYYY') : '-'}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '5%',
      render: (_: any, record: SubCustomerRegistration) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for registration:', record.id);
              handleEditRegistration(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Registration"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for registration:', record.id);
              handleDeleteRegistration(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Registration"
          />
        </Space>
      ),
    },
  ];

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        {/* Main content dengan padding top untuk menghindari navbar */}
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6">
            <Button 
              type="text" 
              icon={<LeftOutlined />}
              className="flex items-center text-gray-600 hover:text-gray-800"
              style={{ fontSize: '14px' }}
            >
              Back
            </Button>
            
            <Button 
              type="primary"
              style={{ 
                backgroundColor: '#F97316', 
                borderColor: '#F97316',
                fontSize: '14px',
                fontWeight: '500',
                height: '36px',
                borderRadius: '6px'
              }}
              className="hover:bg-orange-600"
              onClick={() => router.push('/dashboard/sub-customer-registration/add-sub-customer-registration')}
            >
              Add Sub Customer
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6 flex-wrap">
              <Input
                placeholder="Search by store name, owner, ID, or phone"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '300px'
                }}
              />

              <Input
                placeholder="Main Customer ID"
                value={mainCustomerIdFilter}
                onChange={(e) => setMainCustomerIdFilter(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '150px'
                }}
              />
              
              <Select
                value={statusFilter || 'All Status'}
                onChange={(value) => setStatusFilter(value === 'All Status' ? '' : value)}
                style={{ 
                  width: 150, 
                  height: '36px'
                }}
                className="text-gray-500"
                placeholder="Filter by Status"
              >
                <Option value="All Status">All Status</Option>
                <Option value="pending">Pending</Option>
                <Option value="approved">Approved</Option>
                <Option value="rejected">Rejected</Option>
              </Select>

              <Select
                value={channelFilter || 'All Channels'}
                onChange={setChannelFilter}
                style={{ 
                  width: 150, 
                  height: '36px'
                }}
                className="text-gray-500"
                placeholder="Filter by Channel"
              >
                <Option value="All Channels">All Channels</Option>
                {uniqueChannels.map(channel => (
                  <Option key={channel} value={channel} style={{ textTransform: 'capitalize' }}>
                    {channel}
                  </Option>
                ))}
              </Select>
              
              <RangePicker
                value={dateRange}
                onChange={setDateRange}
                style={{ 
                  height: '36px'
                }}
                className="text-gray-500"
                placeholder={['Start Date', 'End Date']}
                format="DD/MM/YYYY"
                allowClear
              />

              {/* Clear Filters Button */}
              {(mainCustomerIdFilter || statusFilter || channelFilter || dateRange || searchTerm) && (
                <Button
                  onClick={() => {
                    setSearchTerm('');
                    setMainCustomerIdFilter('');
                    setStatusFilter('');
                    setChannelFilter('');
                    setDateRange(null);
                  }}
                  style={{ 
                    height: '36px',
                    borderColor: '#d9d9d9'
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredRegistrations}
              loading={loading}
              rowKey="id"
              size="middle"
              pagination={{
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total} results`,
                pageSizeOptions: ['10', '25', '50'],
                defaultPageSize: 10,
                className: "custom-pagination",
                itemRender: (current, type, originalElement) => {
                  if (type === 'page') {
                    return (
                      <Button
                        size="small"
                        type="default"
                        className="bg-transparent border-gray-300 text-gray-500 text-sm w-8 h-8"
                      >
                        {current}
                      </Button>
                    );
                  }
                  if (type === 'prev' || type === 'next') {
                    return (
                      <Button
                        size="small"
                        type="default"
                        className="bg-transparent border-gray-300 text-gray-500 text-sm w-8 h-8"
                      >
                        {type === 'prev' ? '<' : '>'}
                      </Button>
                    );
                  }
                  return originalElement;
                },
              }}
              className="ant-table-custom"
              style={{
                fontSize: '14px'
              }}
            />

            {/* Show filter summary */}
            {(mainCustomerIdFilter || statusFilter) && (
              <div className="mt-4 text-sm text-gray-600">
                <span className="font-medium">Active API Filters: </span>
                {mainCustomerIdFilter && (
                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded mr-2">
                    Customer ID: {mainCustomerIdFilter}
                  </span>
                )}
                {statusFilter && (
                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded mr-2">
                    Status: {statusFilter}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>
    </div>
  );
}