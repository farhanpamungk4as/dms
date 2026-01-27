'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, Tooltip } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined, ReloadOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface IntegrationLog {
  id: number;
  entity_type: string;
  entity_id: number;
  integration_type: string;
  action: string;
  status: string;
  code: string | null;
  request_payload: string;
  response_payload: string | null;
  error_message: string | null;
  external_id: string | null;
  retry_count: number;
  max_retries: number;
  next_retry_at: string | null;
  created_at: string;
  updated_at: string;
}

interface Pagination {
  limit: number;
  page: number;
  total: number;
  total_pages: number;
}

interface ApiResponse {
  code: number;
  data: IntegrationLog[];
  pagination: Pagination;
  message: string;
  status: string;
}

export default function IntegrationLogsPage() {
  const router = useRouter();
  const [integrationLogs, setIntegrationLogs] = useState<IntegrationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [integrationTypeFilter, setIntegrationTypeFilter] = useState<string>('');
  const [actionFilter, setActionFilter] = useState<string>('');
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);

  // Debounce search
  const [searchDebounced, setSearchDebounced] = useState('');
  
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchDebounced(searchTerm);
      setCurrentPage(1); // Reset to first page when searching
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const handleViewDetails = (logId: number) => {
    console.log('View details clicked for log:', logId);
    router.push(`/dashboard/log/integration-log/details/${logId}`);
  };

  const handleRetry = async (logId: number) => {
    console.log('Retry clicked for log:', logId);
    try {
      await apiClient.post(`/api/v1/integration-logs/${logId}/retry`);
      // Refresh the data after retry
      fetchIntegrationLogs(currentPage, pageSize, searchDebounced, entityTypeFilter, statusFilter, integrationTypeFilter, actionFilter);
    } catch (error) {
      console.error('Error retrying integration log:', error);
    }
  };

  const fetchIntegrationLogs = async (
    page: number, 
    limit: number, 
    search?: string, 
    entityType?: string, 
    status?: string, 
    integrationType?: string, 
    action?: string
  ) => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      
      // Add search parameter
      if (search && search.trim()) {
        params.append('search', search.trim());
      }
      
      // Add filters
      if (entityType && entityType !== 'Entity Type' && entityType !== '') {
        params.append('entity_type', entityType);
      }
      
      if (status && status !== 'Status' && status !== '') {
        params.append('status', status);
      }
      
      if (integrationType && integrationType !== 'Integration Type' && integrationType !== '') {
        params.append('integration_type', integrationType);
      }
      
      if (action && action !== 'Action' && action !== '') {
        params.append('action', action);
      }

      const queryString = params.toString();
      const url = `/api/v1/integration-logs${queryString ? `?${queryString}` : ''}`;
      
      console.log('Fetching integration logs with URL:', url);
      
      const response = await apiClient.get<ApiResponse>(url);
      
      if (response.data && response.data.data) {
        setIntegrationLogs(response.data.data);
        setTotalRecords(response.data.pagination?.total || 0);
      } else {
        setIntegrationLogs([]);
        setTotalRecords(0);
      }
    } catch (error) {
      console.error('Error fetching integration logs:', error);
      setIntegrationLogs([]);
      setTotalRecords(0);
    } finally {
      setLoading(false);
    }
  };

  // Initial load and when dependencies change
  useEffect(() => {
    fetchIntegrationLogs(currentPage, pageSize, searchDebounced, entityTypeFilter, statusFilter, integrationTypeFilter, actionFilter);
  }, [currentPage, pageSize, searchDebounced, entityTypeFilter, statusFilter, integrationTypeFilter, actionFilter]);

  // Handle pagination change
  const handleTableChange = (pagination: any) => {
    const { current, pageSize: newPageSize } = pagination;
    setCurrentPage(current);
    if (newPageSize !== pageSize) {
      setPageSize(newPageSize);
      setCurrentPage(1); // Reset to first page when page size changes
    }
  };

  // Handle filter changes
  const handleEntityTypeFilterChange = (value: string) => {
    setEntityTypeFilter(value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handleIntegrationTypeFilterChange = (value: string) => {
    setIntegrationTypeFilter(value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handleActionFilterChange = (value: string) => {
    setActionFilter(value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handleRefresh = () => {
    fetchIntegrationLogs(currentPage, pageSize, searchDebounced, entityTypeFilter, statusFilter, integrationTypeFilter, actionFilter);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'success':
        return 'green';
      case 'failed':
        return 'red';
      case 'pending':
        return 'orange';
      case 'retrying':
        return 'blue';
      default:
        return 'default';
    }
  };

  const truncatePayload = (payload: string, maxLength: number = 100) => {
    if (!payload) return '-';
    return payload.length > maxLength ? `${payload.substring(0, maxLength)}...` : payload;
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: '6%',
      render: (id: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>#{id}</span>
      ),
    },
    {
      title: 'Entity Type',
      dataIndex: 'entity_type',
      key: 'entity_type',
      width: '12%',
      render: (entity_type: string) => (
        <Tag color="blue" style={{ fontSize: '12px' }}>
          {entity_type.replace('_', ' ').toUpperCase()}
        </Tag>
      ),
    },
    {
      title: 'Integration',
      dataIndex: 'integration_type',
      key: 'integration_type',
      width: '10%',
      render: (integration_type: string) => (
        <span style={{ color: '#374151', fontSize: '14px', textTransform: 'uppercase' }}>
          {integration_type}
        </span>
      ),
    },
    {
      title: 'Action',
      dataIndex: 'action',
      key: 'action',
      width: '8%',
      render: (action: string) => (
        <Tag color="purple" style={{ fontSize: '12px' }}>
          {action.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: '8%',
      render: (status: string) => (
        <Tag color={getStatusColor(status)} style={{ fontSize: '12px' }}>
          {status.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: 'Entity ID',
      dataIndex: 'entity_id',
      key: 'entity_id',
      width: '8%',
      render: (entity_id: number) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{entity_id}</span>
      ),
    },
    {
      title: 'Code',
      dataIndex: 'code',
      key: 'entity_id',
      width: '8%',
      render: (entity_id: number) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{entity_id}</span>
      ),
    },
    {
      title: 'Error Message',
      dataIndex: 'error_message',
      key: 'error_message',
      width: '20%',
      render: (error_message: string) => (
        <Tooltip title={error_message} placement="topLeft">
          <span style={{ color: '#dc2626', fontSize: '12px' }}>
            {error_message ? truncatePayload(error_message, 80) : '-'}
          </span>
        </Tooltip>
      ),
    },
    {
      title: 'Retry Count',
      dataIndex: 'retry_count',
      key: 'retry_count',
      width: '8%',
      render: (retry_count: number, record: IntegrationLog) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {retry_count}/{record.max_retries}
        </span>
      ),
    },
    {
      title: 'Created At',
      dataIndex: 'created_at',
      key: 'created_at',
      width: '10%',
      render: (created_at: string) => (
        <span style={{ color: '#374151', fontSize: '12px' }}>
          {new Date(created_at).toLocaleDateString('id-ID', {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '10%',
      render: (_: any, record: IntegrationLog) => (
        <Space size="small">
          <Button 
            type="text"
            icon={<EyeOutlined style={{ fontSize: '16px' }} />}
            onClick={() => handleViewDetails(record.id)}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '4px 8px',
              height: '28px',
              minWidth: '28px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="View Details"
          />
          {record.status === 'failed' && record.retry_count < record.max_retries && (
            <Button 
              type="text"
              icon={<ReloadOutlined style={{ fontSize: '16px' }} />}
              onClick={() => handleRetry(record.id)}
              style={{ 
                color: '#52c41a', 
                fontSize: '16px',
                padding: '4px 8px',
                height: '28px',
                minWidth: '28px'
              }}
              className="hover:bg-green-50 flex items-center justify-center"
              title="Retry"
            />
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          {/* Header Section */}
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
            
            <h1 className="text-2xl font-semibold text-gray-900">
              Integration Logs
            </h1>
            
            <Button 
              type="primary"
              icon={<ReloadOutlined />}
              style={{ 
                backgroundColor: '#F97316', 
                borderColor: '#F97316',
                fontSize: '14px',
                fontWeight: '500',
                height: '36px',
                borderRadius: '6px'
              }}
              className="hover:bg-orange-600"
              onClick={handleRefresh}
              loading={loading}
            >
              Refresh
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6 flex-wrap">
              <Input
                placeholder="Search logs..."
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '250px'
                }}
                allowClear
              />
              
              <Select
                value={statusFilter || 'Status'}
                onChange={handleStatusFilterChange}
                style={{ 
                  width: 120,
                  height: '36px'
                }}
              >
                <Option value="Status">Status</Option>
                <Option value="success">Success</Option>
                <Option value="failed">Failed</Option>
                <Option value="pending">Pending</Option>
                <Option value="retrying">Retrying</Option>
              </Select>

              <Select
                value={entityTypeFilter || 'Entity Type'}
                onChange={handleEntityTypeFilterChange}
                style={{ 
                  width: 150,
                  height: '36px'
                }}
              >
                <Option value="Entity Type">Entity Type</Option>
                <Option value="customer_registration">Customer Registration</Option>
                <Option value="sales_order">Sales Order</Option>
                <Option value="invoice">Invoice</Option>
                <Option value="payment">Payment</Option>
              </Select>

              <Select
                value={integrationTypeFilter || 'Integration Type'}
                onChange={handleIntegrationTypeFilterChange}
                style={{ 
                  width: 150,
                  height: '36px'
                }}
              >
                <Option value="Integration Type">Integration Type</Option>
                <Option value="crm">CRM</Option>
                <Option value="erp">ERP</Option>
                <Option value="accounting">Accounting</Option>
                <Option value="warehouse">Warehouse</Option>
              </Select>

              <Select
                value={actionFilter || 'Action'}
                onChange={handleActionFilterChange}
                style={{ 
                  width: 120,
                  height: '36px'
                }}
              >
                <Option value="Action">Action</Option>
                <Option value="create">Create</Option>
                <Option value="update">Update</Option>
                <Option value="delete">Delete</Option>
                <Option value="sync">Sync</Option>
              </Select>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={integrationLogs}
              loading={loading}
              rowKey="id"
              size="small"
              scroll={{ x: 1200 }}
              onChange={handleTableChange}
              pagination={{
                current: currentPage,
                pageSize: pageSize,
                total: totalRecords,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50', '100'],
                className: "custom-pagination",
                itemRender: (current, type, originalElement) => {
                  if (type === 'page') {
                    return (
                      <Button
                        size="small"
                        type={current === currentPage ? "primary" : "default"}
                        className={current === currentPage ? 
                          "bg-orange-500 border-orange-500 text-white text-sm w-8 h-8" :
                          "bg-transparent border-gray-300 text-gray-500 text-sm w-8 h-8"
                        }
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