'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Select, Space, DatePicker, Switch, Form, Row, Col, Card, message, Tag } from 'antd';
import { LeftOutlined, EyeOutlined, PlayCircleOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface User {
  id: number;
  code: string;
  sales_code: string;
  employee_code: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone: string;
  location: string;
  role: string;
}

interface Branch {
  id: number;
  name: string;
  code: string;
}

interface PJPGeneratorParams {
  salesman_ids: number[];
  start_date: string;
  end_date: string;
  branches: number[];
  pjp_type: string;
  overwrite: boolean;
}

interface Stop {
  customer_id: number;
  customer_name: string;
  sequence: number;
  preferred_time: string;
  week_cycle: string;
  day_of_week: string;
}

interface PreviewData {
  date: string;
  day_of_week: string;
  day_of_week_name: string;
  week_cycle: string;
  week_of_month: number;
  week_of_year: number;
  salesman_id: number;
  salesman_name: string;
  branch_id: number;
  branch_name: string;
  branch: string;
  pjp_type: string;
  stops: Stop[];
}

interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T;
}

export default function PJPGeneratorPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewData[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  
  // Form states
  const [salesmanIds, setSalesmanIds] = useState<number[]>([]);
  const [branches, setBranches] = useState<number[]>([]);
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
  const [pjpType, setPjpType] = useState<string>('Customer');
  const [overwrite, setOverwrite] = useState<boolean>(false);

  // Data states
  const [users, setUsers] = useState<User[]>([]);
  const [branchOptions, setBranchOptions] = useState<Branch[]>([]);
  
  // Loading states
  const [initialLoading, setInitialLoading] = useState(true);

  // Initial load - fetch users dan branches
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setInitialLoading(true);
        
        const [usersRes, branchesRes] = await Promise.all([
          apiClient.get<ApiResponse<User[]>>('/api/v1/users'),
          apiClient.get<ApiResponse<Branch[]>>('/api/v1/branches')
        ]);

        if (usersRes.data.data) {
          setUsers(usersRes.data.data);
        }

        if (branchesRes.data.data) {
          setBranchOptions(branchesRes.data.data);
        }

      } catch (error) {
        console.error('Error fetching initial data:', error);
        message.error('Failed to load initial data');
      } finally {
        setInitialLoading(false);
      }
    };

    fetchInitialData();
  }, []);

  const handlePreview = async () => {
    try {
      setPreviewLoading(true);
      
      if (!dateRange) {
        message.error('Please select date range');
        return;
      }

      if (salesmanIds.length === 0) {
        message.error('Please select at least one salesman');
        return;
      }

      if (branches.length === 0) {
        message.error('Please select at least one branch');
        return;
      }

      const params: PJPGeneratorParams = {
        salesman_ids: salesmanIds,
        start_date: dateRange[0].format('YYYY-MM-DD'),
        end_date: dateRange[1].format('YYYY-MM-DD'),
        branches: branches,
        pjp_type: pjpType,
        overwrite: overwrite
      };

      console.log('Preview params:', params);
      
      const response = await apiClient.post<ApiResponse<PreviewData[]>>('/api/v1/pjp-generator/preview', params);
      
      if (response.data.data) {
        setPreviewData(response.data.data);
        message.success('Preview generated successfully');
      }
      
    } catch (error) {
      console.error('Error generating preview:', error);
      message.error('Failed to generate preview');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleGenerate = async () => {
    try {
      setLoading(true);
      
      if (!dateRange) {
        message.error('Please select date range');
        return;
      }

      if (salesmanIds.length === 0) {
        message.error('Please select at least one salesman');
        return;
      }

      if (branches.length === 0) {
        message.error('Please select at least one branch');
        return;
      }

      const params: PJPGeneratorParams = {
        salesman_ids: salesmanIds,
        start_date: dateRange[0].format('YYYY-MM-DD'),
        end_date: dateRange[1].format('YYYY-MM-DD'),
        branches: branches,
        pjp_type: pjpType,
        overwrite: overwrite
      };

      console.log('Generate params:', params);
      
      const response = await apiClient.post('/api/v1/pjp-generator/generate', params);
      
      message.success('PJP generated successfully');
    } catch (error) {
      console.error('Error generating PJP:', error);
      message.error('Failed to generate PJP');
    } finally {
      setLoading(false);
    }
  };

  const previewColumns = [
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      width: '12%',
      render: (date: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {new Date(date).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Day',
      dataIndex: 'day_of_week_name',
      key: 'day_of_week_name',
      width: '8%',
      render: (day: string) => (
        <Tag color="blue" style={{ fontSize: '12px' }}>{day}</Tag>
      ),
    },
    {
      title: 'Salesman',
      dataIndex: 'salesman_name',
      key: 'salesman_name',
      width: '15%',
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{name}</span>
      ),
    },
    {
      title: 'Branch',
      dataIndex: 'branch_name',
      key: 'branch_name',
      width: '12%',
      render: (name: string, record: PreviewData) => (
        <div>
          <span style={{ color: '#374151', fontSize: '14px' }}>{name}</span>
          <br />
          <span style={{ color: '#6b7280', fontSize: '12px' }}>({record.branch})</span>
        </div>
      ),
    },
    {
      title: 'Week Cycle',
      dataIndex: 'week_cycle',
      key: 'week_cycle',
      width: '10%',
      render: (cycle: string) => (
        <Tag color="green" style={{ fontSize: '12px' }}>{cycle}</Tag>
      ),
    },
    {
      title: 'Customers',
      dataIndex: 'stops',
      key: 'stops',
      width: '25%',
      render: (stops: Stop[]) => (
        <div>
          {stops.map((stop, index) => (
            <div key={index} style={{ marginBottom: '4px' }}>
              <span style={{ color: '#374151', fontSize: '13px' }}>
                {stop.sequence}. {stop.customer_name}
              </span>
              <br />
              <span style={{ color: '#6b7280', fontSize: '11px' }}>
                {stop.preferred_time}
              </span>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: 'PJP Type',
      dataIndex: 'pjp_type',
      key: 'pjp_type',
      width: '10%',
      render: (type: string) => (
        <Tag color="orange" style={{ fontSize: '12px' }}>{type}</Tag>
      ),
    },
    {
      title: 'Week Info',
      key: 'week_info',
      width: '8%',
      render: (record: PreviewData) => (
        <div>
          <span style={{ color: '#6b7280', fontSize: '12px' }}>
            W{record.week_of_month}/M
          </span>
          <br />
          <span style={{ color: '#6b7280', fontSize: '12px' }}>
            W{record.week_of_year}/Y
          </span>
        </div>
      ),
    },
  ];

  if (initialLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-64">
              <div className="text-lg text-gray-600">Loading...</div>
            </div>
          </main>
        </div>
      </div>
    );
  }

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
            
            <h1 className="text-2xl font-semibold text-gray-800">PJP Generator</h1>
          </div>

          {/* Parameter Setting Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Set Parameters</h2>
            
            <Form form={form} layout="vertical">
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="Salesman" >
                    <Select
                      mode="multiple"
                      placeholder="Select Salesman"
                      value={salesmanIds}
                      onChange={setSalesmanIds}
                      style={{ width: '100%' }}
                      showSearch
                      optionFilterProp="label"
                      filterOption={(input, option) =>
                        option?.label?.toString().toLowerCase().includes(input.toLowerCase()) ?? false
                      }
                      options={users.map(user => ({
                        value: user.id,
                        label: `${user.full_name} - ${user.sales_code}`
                      }))}
                    />
                  </Form.Item>
                </Col>
                
                <Col span={12}>
                  <Form.Item label="Branches">
                    <Select
                      mode="multiple"
                      placeholder="Select Branches"
                      value={branches}
                      onChange={setBranches}
                      style={{ width: '100%' }}
                      showSearch
                      optionFilterProp="label"
                      filterOption={(input, option) =>
                        option?.label?.toString().toLowerCase().includes(input.toLowerCase()) ?? false
                      }
                      options={branchOptions.map(branch => ({
                        value: branch.id,
                        label: `${branch.name} - ${branch.code}`
                      }))}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="Date Range" >
                    <RangePicker
                      style={{ width: '100%' }}
                      value={dateRange}
                      onChange={(dates) => {
                        if (dates && dates[0] && dates[1]) {
                          setDateRange([dates[0], dates[1]]);
                        } else {
                          setDateRange(null);
                        }
                      }}
                      format="YYYY-MM-DD"
                    />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item label="PJP Type" >
                    <Select
                      value={pjpType}
                      onChange={setPjpType}
                      style={{ width: '100%' }}
                      options={[
                        { value: 'Customer', label: 'Customer' },
                        { value: 'Prospect', label: 'Prospect' },
                        { value: 'Mixed', label: 'Mixed' }
                      ]}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="Overwrite Existing">
                    <Switch
                      checked={overwrite}
                      onChange={setOverwrite}
                      checkedChildren="Yes"
                      unCheckedChildren="No"
                    />
                  </Form.Item>
                </Col>
              </Row>

              <div className="flex gap-4 mt-6">
                <Button
                  type="default"
                  icon={<EyeOutlined />}
                  onClick={handlePreview}
                  loading={previewLoading}
                  style={{ 
                    borderColor: '#1890ff',
                    color: '#1890ff',
                    fontSize: '14px',
                    fontWeight: '500',
                    height: '36px',
                    borderRadius: '6px'
                  }}
                >
                  Preview
                </Button>
                
                <Button
                  type="primary"
                  icon={<PlayCircleOutlined />}
                  onClick={handleGenerate}
                  loading={loading}
                  style={{ 
                    backgroundColor: '#F97316', 
                    borderColor: '#F97316',
                    fontSize: '14px',
                    fontWeight: '500',
                    height: '36px',
                    borderRadius: '6px'
                  }}
                  className="hover:bg-orange-600"
                >
                  Generate PJP
                </Button>
              </div>
            </Form>
          </div>

          {/* Preview Results Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Preview Results</h2>
            
            {previewData.length > 0 ? (
              <Table
                columns={previewColumns}
                dataSource={previewData}
                loading={previewLoading}
                rowKey={(record) => `${record.salesman_id}-${record.date}-${record.branch_id}`}
                size="middle"
                scroll={{ x: 1200 }}
                pagination={{
                  showSizeChanger: true,
                  showQuickJumper: false,
                  showTotal: (total, range) => 
                    `Showing ${range[0]} - ${range[1]} of ${total}`,
                  pageSizeOptions: ['10', '25', '50'],
                  defaultPageSize: 10,
                  className: "custom-pagination",
                }}
                className="ant-table-custom"
                style={{ fontSize: '14px' }}
              />
            ) : (
              <div className="text-center text-gray-500 py-8">
                <EyeOutlined style={{ fontSize: '48px', color: '#d1d5db', marginBottom: '16px' }} />
                <p>Click "Preview" button to see the generated PJP schedule</p>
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