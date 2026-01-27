'use client';

import { useState } from 'react';
import { Table, Button, DatePicker, Form, Row, Col, message, Tag } from 'antd';
import { LeftOutlined, PlayCircleOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;

interface AttendanceRecord {
  id: number;
  user_id: number;
  work_date: string;
  shift_id: number | null;
  late_minutes: number;
  early_leave_minutes: number;
  status: string;
  in_time: string | null;
  out_time: string | null;
}

interface ProcessParams {
  start_date: string;
  end_date: string;
}

interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T;
}

export default function AttendanceProcessorPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AttendanceRecord[]>([]);
  
  // Form states
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

  const handleProcess = async () => {
    try {
      setLoading(true);
      
      if (!dateRange) {
        message.error('Please select date range');
        return;
      }

      const params: ProcessParams = {
        start_date: dateRange[0].format('YYYY-MM-DD'),
        end_date: dateRange[1].format('YYYY-MM-DD'),
      };

      console.log('Process params:', params);
      
      const response = await apiClient.post<ApiResponse<AttendanceRecord[]>>('/api/v1/attendance/process-records-range', params);
      
      if (response.data.data) {
        setResults(response.data.data);
        message.success(response.data.message || 'Attendance records processed successfully');
      }
      
    } catch (error) {
      console.error('Error processing attendance records:', error);
      message.error('Failed to process attendance records');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'present':
        return 'green';
      case 'absent':
        return 'red';
      case 'late':
        return 'orange';
      case 'partial':
        return 'yellow';
      default:
        return 'default';
    }
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: '8%',
      render: (id: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {id}
        </span>
      ),
    },
    {
      title: 'User ID',
      dataIndex: 'user_id',
      key: 'user_id',
      width: '10%',
      render: (userId: number) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{userId}</span>
      ),
    },
    {
      title: 'Work Date',
      dataIndex: 'work_date',
      key: 'work_date',
      width: '12%',
      render: (date: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {new Date(date).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: '10%',
      render: (status: string) => (
        <Tag color={getStatusColor(status)} style={{ fontSize: '12px' }}>
          {status}
        </Tag>
      ),
    },
    {
      title: 'Shift ID',
      dataIndex: 'shift_id',
      key: 'shift_id',
      width: '10%',
      render: (shiftId: number | null) => (
        <span style={{ color: '#6b7280', fontSize: '14px' }}>
          {shiftId || '-'}
        </span>
      ),
    },
    {
      title: 'In Time',
      dataIndex: 'in_time',
      key: 'in_time',
      width: '12%',
      render: (inTime: string | null) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {inTime ? new Date(inTime).toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit' 
          }) : '-'}
        </span>
      ),
    },
    {
      title: 'Out Time',
      dataIndex: 'out_time',
      key: 'out_time',
      width: '12%',
      render: (outTime: string | null) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {outTime ? new Date(outTime).toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit' 
          }) : '-'}
        </span>
      ),
    },
    {
      title: 'Late Minutes',
      dataIndex: 'late_minutes',
      key: 'late_minutes',
      width: '12%',
      render: (minutes: number) => (
        <span style={{ 
          color: minutes > 0 ? '#dc2626' : '#6b7280', 
          fontSize: '14px',
          fontWeight: minutes > 0 ? '500' : 'normal'
        }}>
          {minutes} min
        </span>
      ),
    },
    {
      title: 'Early Leave',
      dataIndex: 'early_leave_minutes',
      key: 'early_leave_minutes',
      width: '14%',
      render: (minutes: number) => (
        <span style={{ 
          color: minutes > 0 ? '#dc2626' : '#6b7280', 
          fontSize: '14px',
          fontWeight: minutes > 0 ? '500' : 'normal'
        }}>
          {minutes} min
        </span>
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
            
            <h1 className="text-2xl font-semibold text-gray-800">Attendance Records Processor</h1>
          </div>

          {/* Parameter Setting Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Set Date Range</h2>
            
            <Form form={form} layout="vertical">
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="Date Range" required>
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
                      placeholder={['Start Date', 'End Date']}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <div className="flex gap-4 mt-6">
                <Button
                  type="primary"
                  icon={<PlayCircleOutlined />}
                  onClick={handleProcess}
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
                  Process Attendance Records
                </Button>
              </div>
            </Form>
          </div>

          {/* Results Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Processing Results</h2>
            
            {results.length > 0 ? (
              <Table
                columns={columns}
                dataSource={results}
                loading={loading}
                rowKey="id"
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
                <PlayCircleOutlined style={{ fontSize: '48px', color: '#d1d5db', marginBottom: '16px' }} />
                <p>Select date range and click "Process Attendance Records" to see results</p>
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