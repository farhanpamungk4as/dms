'use client';

import { useState, useRef } from 'react';
import { Card, Button, Select, Upload, Form, Row, Col, message, Table, Tag, Divider, Modal } from 'antd';
import { LeftOutlined, UploadOutlined, FileExcelOutlined, CheckCircleOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import type { UploadFile, UploadProps } from 'antd';
import { data } from 'framer-motion/client';

const { Option } = Select;

interface ImportResult {
  success_count: number;
  error_count: number;
  total_processed: number;
  errors: ImportError[];
  success_data: any[];
  
}

interface ImportError {
  row: number;
  field: string;
  message: string;
  value: any;
}

// New interface for the actual API response structure
interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T; // This will be the array of successful records
}

export default function DataImportPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const fileInputRef = useRef<any>(null);
  
  // Form states
  const [importType, setImportType] = useState<string>('');
  const [operationType, setOperationType] = useState<string>('insert');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  // Loading and result states
  const [loading, setLoading] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState({
  message: "",
  data: [],
});

  const [errorDetails, setErrorDetails] = useState('');

  const handleImportTypeChange = (value: string) => {
    setImportType(value);
    setImportResult(null);
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleOperationTypeChange = (value: string) => {
    setOperationType(value);
    setImportResult(null);
  };

  const uploadProps: UploadProps = {
    beforeUpload: (file) => {
      const isCsv = file.type === 'text/csv' || 
                    file.type === 'application/csv' ||
                    file.name.endsWith('.csv');
      
      if (!isCsv) {
        message.error('You can only upload CSV files (.csv)!');
        return false;
      }

      const isLt10M = file.size / 1024 / 1024 < 10;
      if (!isLt10M) {
        message.error('File must be smaller than 10MB!');
        return false;
      }

      setSelectedFile(file);
      setImportResult(null);
      return false; // Prevent automatic upload
    },
    onRemove: () => {
      setSelectedFile(null);
      setImportResult(null);
    },
    fileList: selectedFile ? [selectedFile as any] : [],
    maxCount: 1,
  };

  const handleImport = async () => {
    try {
      if (!importType) {
        message.error('Please select import type');
        return;
      }

      if (!selectedFile) {
        message.error('Please select a file to import');
        return;
      }

      setLoading(true);

      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('operation', operationType);

      // Determine API endpoint based on import type
      // Tentukan endpoint berdasarkan import type
const endpointMap: Record<string, string> = {
  'pjp-masters': '/api/v1/bulk-import/pjp-masters',
  'pjps': '/api/v1/bulk-import/pjps',
  'sales-orders': '/api/v1/bulk-import/sales-orders',
  'users': '/api/v1/bulk-import/users',
  'customers': '/api/v1/bulk-import/customers',
  'item-prices': '/api/v1/bulk-import/item-prices',
  'items': '/api/v1/bulk-import/items',
  'warehouses': '/api/v1/bulk-import/warehouses',
};

const endpoint = endpointMap[importType];

if (!endpoint) {
  message.error('Invalid import type');
  return;
}

      console.log('Import params:', {
        importType,
        operationType,
        fileName: selectedFile.name,
        endpoint
      });

      const response = await apiClient.post<ApiResponse<any[]>>(endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Transform the response to match our ImportResult interface
      if (response.data && response.data.data) {
        const successData = response.data.data || [];
        const transformedResult: ImportResult = {
          success_count: successData.length,
          error_count: 0, // Assume no errors if we get successful response
          total_processed: successData.length,
          errors: [],
          success_data: successData
        };

        setImportResult(transformedResult);
        
        if (transformedResult.success_count > 0) {
          message.success(`Import completed successfully! ${transformedResult.success_count} records processed.`);
        } else {
          message.warning('Import completed but no records were processed.');
        }
      }

    } catch (error: any) {
      console.error('Error importing data:', error);
      
      // Handle error response that might contain validation errors
      if (error.response?.data) {
        const errorResponse = error.response.data;
        setErrorMessage({'message': errorResponse.message , 'data': errorResponse.data});
        setErrorDetails(errorResponse.error || '');
        setErrorModalVisible(true);
        let errorMessage = 'Failed to import data';
        
        // Check if error response contains validation errors
        if (errorResponse.errors && Array.isArray(errorResponse.errors)) {
          const transformedResult: ImportResult = {
            success_count: 0,
            error_count: errorResponse.errors.length,
            total_processed: errorResponse.errors.length,
            errors: errorResponse.errors,
            success_data: []
          };

          setImportResult(transformedResult);
          message.error(`Import failed with ${errorResponse.errors.length} errors. Please check the details below.`);
        } else {
          const errorMessage = errorResponse.message || 'Failed to import data';
          message.error(errorMessage);
        }
      } else {
        message.error('Failed to import data. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    if (!importType) {
      message.error('Please select import type first');
      return;
    }

    const templateUrls = {
      'pjp-masters': '/templates/pjp-masters-template.csv',
      'pjps': '/templates/pjps-template.csv',
      'users': '/templates/users.csv',
      'customers': '/templates/customers.csv',
      'item-prices': '/templates/item-prices.csv',
      'items': '/templates/items.csv',
      'sales-orders': '/templates/sales-orders.csv',
      'warehouses': '/templates/warehouses.csv',
    };

    const link = document.createElement('a');
    link.href = templateUrls[importType as keyof typeof templateUrls];
    link.download = `${importType}-template.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Error table columns
  const errorColumns = [
    {
      title: 'Row',
      dataIndex: 'row',
      key: 'row',
      width: '10%',
      render: (row: number) => (
        <Tag color="red" style={{ fontSize: '12px' }}>Row {row}</Tag>
      ),
    },
    {
      title: 'Field',
      dataIndex: 'field',
      key: 'field',
      width: '20%',
      render: (field: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{field}</span>
      ),
    },
    {
      title: 'Value',
      dataIndex: 'value',
      key: 'value',
      width: '25%',
      render: (value: any) => (
        <span style={{ color: '#6b7280', fontSize: '13px' }}>
          {value?.toString() || 'N/A'}
        </span>
      ),
    },
    {
      title: 'Error Message',
      dataIndex: 'message',
      key: 'message',
      width: '45%',
      render: (message: string) => (
        <span style={{ color: '#dc2626', fontSize: '13px' }}>{message}</span>
      ),
    },
  ];

  // Helper function to render different field types
  const renderFieldValue = (value: any, key: string) => {
    // Handle boolean values
    if (typeof value === 'boolean') {
      return (
        <Tag color={value ? 'success' : 'error'} style={{ fontSize: '12px' }}>
          {value ? 'Active' : 'Inactive'}
        </Tag>
      );
    }

    // Handle day_of_week mapping
    if (key === 'day_of_week') {
      const dayNames = {
        '1': 'Monday',
        '2': 'Tuesday', 
        '3': 'Wednesday',
        '4': 'Thursday',
        '5': 'Friday',
        '6': 'Saturday',
        '7': 'Sunday'
      };
      const dayName = dayNames[value as keyof typeof dayNames] || value;
      return (
        <Tag color="orange" style={{ fontSize: '12px' }}>
          {dayName}
        </Tag>
      );
    }

    // Handle ID fields
    if (key === 'id') {
      return (
        <Tag color="blue" style={{ fontSize: '12px' }}>
          #{value}
        </Tag>
      );
    }

    // Handle week_cycle
    if (key === 'week_cycle') {
      return (
        <Tag color="purple" style={{ fontSize: '12px' }}>
          {value || 'N/A'}
        </Tag>
      );
    }

    // Handle time fields
    if (key.includes('time') || key.includes('Time')) {
      return (
        <Tag color="green" style={{ fontSize: '12px' }}>
          {value || 'N/A'}
        </Tag>
      );
    }

    // Handle sequence or order fields
    if (key === 'sequence' || key === 'order') {
      return (
        <span style={{ 
          color: '#374151', 
          fontSize: '13px', 
          fontWeight: '500',
          background: '#f3f4f6',
          padding: '2px 8px',
          borderRadius: '4px'
        }}>
          {value || 'N/A'}
        </span>
      );
    }

    // Handle customer_id, salesman_id, etc.
    if (key.includes('_id') || key.includes('Id')) {
      return (
        <span style={{ color: '#374151', fontSize: '13px', fontWeight: '500' }}>
          {value || 'N/A'}
        </span>
      );
    }

    // Handle dates
    if (key.includes('date') || key.includes('Date') || key.includes('created') || key.includes('updated')) {
      return (
        <span style={{ color: '#6b7280', fontSize: '12px' }}>
          {value ? new Date(value).toLocaleDateString() : 'N/A'}
        </span>
      );
    }

    // Default rendering
    return (
      <span style={{ color: '#374151', fontSize: '13px' }}>
        {value?.toString() || 'N/A'}
      </span>
    );
  };

  // Dynamic success table columns based on actual data
  const getDynamicSuccessColumns = () => {
    if (!importResult?.success_data || importResult.success_data.length === 0) {
      return [];
    }

    // Get all unique keys from the success data
    const allKeys = new Set<string>();
    importResult.success_data.forEach(record => {
      Object.keys(record).forEach(key => allKeys.add(key));
    });

    // Convert keys to columns
    const columns = Array.from(allKeys).map(key => {
      // Determine column width based on key type
      let width = '120px';
      if (key === 'id') width = '80px';
      if (key.includes('_id') || key.includes('Id')) width = '100px';
      if (key.includes('message') || key.includes('description')) width = '200px';
      if (key === 'active' || key === 'status') width = '100px';

      return {
        title: key.split('_').map(word => 
          word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' '),
        dataIndex: key,
        key: key,
        width: width,
        render: (value: any) => renderFieldValue(value, key),
      };
    });

    // Sort columns to put important ones first
    const importantKeys = ['id', 'customer_id', 'salesman_id', 'day_of_week', 'week_cycle', 'preferred_time', 'sequence', 'active', 'status'];
    
    return columns.sort((a, b) => {
      const aIndex = importantKeys.indexOf(a.key);
      const bIndex = importantKeys.indexOf(b.key);
      
      if (aIndex !== -1 && bIndex !== -1) {
        return aIndex - bIndex;
      } else if (aIndex !== -1) {
        return -1;
      } else if (bIndex !== -1) {
        return 1;
      } else {
        return a.title.localeCompare(b.title);
      }
    });
  };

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
            
            <h1 className="text-2xl font-semibold text-gray-800">Data Import</h1>
          </div>

          {/* Import Configuration Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Import Configuration</h2>
            
            <Form form={form} layout="vertical">
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item 
                    label="Import Type" 
                    required
                    help="Select what type of data you want to import"
                  >
                    <Select
                      placeholder="Select Import Type"
                      value={importType}
                      onChange={handleImportTypeChange}
                      style={{ width: '100%', height: '48px' }}
                    >
                      <Option value="pjp-masters">
  <div style={{ padding: '4px 0' }}>
    <div style={{ fontWeight: '600', fontSize: '14px', color: '#1f2937' }}>
      PJP Masters
    </div>
    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
      Import master data for PJP configuration
    </div>
  </div>
</Option>

<Option value="pjps">
  <div style={{ padding: '4px 0' }}>
    <div style={{ fontWeight: '600', fontSize: '14px', color: '#1f2937' }}>
      PJP Schedule
    </div>
    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
      Import PJP schedule data
    </div>
  </div>
</Option>

<Option value="users">
  <div style={{ padding: '4px 0' }}>
    <div style={{ fontWeight: '600', fontSize: '14px', color: '#1f2937' }}>
      Users
    </div>
    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
      Import user account data
    </div>
  </div>
</Option>

<Option value="customers">
  <div style={{ padding: '4px 0' }}>
    <div style={{ fontWeight: '600', fontSize: '14px', color: '#1f2937' }}>
      Customers
    </div>
    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
      Import customer information
    </div>
  </div>
</Option>

<Option value="item-prices">
  <div style={{ padding: '4px 0' }}>
    <div style={{ fontWeight: '600', fontSize: '14px', color: '#1f2937' }}>
      Item Prices
    </div>
    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
      Import item price list data
    </div>
  </div>
</Option>

<Option value="items">
  <div style={{ padding: '4px 0' }}>
    <div style={{ fontWeight: '600', fontSize: '14px', color: '#1f2937' }}>
      Items
    </div>
    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
      Import item master data
    </div>
  </div>
</Option>

<Option value="warehouses">
  <div style={{ padding: '4px 0' }}>
    <div style={{ fontWeight: '600', fontSize: '14px', color: '#1f2937' }}>
      Warehouses
    </div>
    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
      Import warehouse master data
    </div>
  </div>
</Option>

                    </Select>
                  </Form.Item>
                </Col>
                
                <Col span={12}>
                  <Form.Item 
                    label="Operation Type"
                    help="Currently only Insert operation is supported"
                  >
                    <Select
                      value={operationType}
                      onChange={handleOperationTypeChange}
                      style={{ width: '100%' }}
                      disabled
                      options={[
                        { value: 'insert', label: 'Insert (Add new records)' },
                        { value: 'update', label: 'Update (Coming soon)', disabled: true },
                        { value: 'upsert', label: 'Upsert (Coming soon)', disabled: true }
                      ]}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={24}>
                  <Form.Item 
                    label="Upload File"
                    help="Upload Excel file (.xlsx, .xls) with your data. Maximum file size: 10MB"
                  >
                    <Upload {...uploadProps} ref={fileInputRef}>
                      <Button 
                        icon={<UploadOutlined />}
                        disabled={!importType}
                        style={{ 
                          borderColor: importType ? '#1890ff' : '#d9d9d9',
                          color: importType ? '#1890ff' : '#8c8c8c'
                        }}
                      >
                        {importType ? 'Select Excel File' : 'Select Import Type First'}
                      </Button>
                    </Upload>
                  </Form.Item>
                </Col>
              </Row>

              <Divider />

              <div className="flex gap-4 justify-between">

                
                <Button
                  type="primary"
                  icon={<UploadOutlined />}
                  onClick={handleImport}
                  loading={loading}
                  disabled={!importType || !selectedFile}
                  style={{ 
                    backgroundColor: importType && selectedFile ? '#F97316' : '#d9d9d9', 
                    borderColor: importType && selectedFile ? '#F97316' : '#d9d9d9',
                    fontSize: '14px',
                    fontWeight: '500',
                    height: '36px',
                    borderRadius: '6px'
                  }}
                  className="hover:bg-orange-600"
                >
                  Start Import
                </Button>
              </div>
            </Form>
          </div>

          {/* Import Results Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Import Results</h2>
            
            {importResult ? (
              <div>
                {/* Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <Card size="small" className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {importResult.total_processed}
                    </div>
                    <div className="text-sm text-gray-600">Total Processed</div>
                  </Card>
                  
                  <Card size="small" className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      <CheckCircleOutlined className="mr-2" />
                      {importResult.success_count}
                    </div>
                    <div className="text-sm text-gray-600">Successful</div>
                  </Card>
                  
                  <Card size="small" className="text-center">
                    <div className="text-2xl font-bold text-red-600">
                      <ExclamationCircleOutlined className="mr-2" />
                      {importResult.error_count}
                    </div>
                    <div className="text-sm text-gray-600">Failed</div>
                  </Card>
                </div>

                {/* Error Details */}
                {importResult.error_count > 0 && (
                  <div className="mb-6">
                    <h3 className="text-md font-semibold text-red-600 mb-3">
                      <ExclamationCircleOutlined className="mr-2" />
                      Import Errors ({importResult.error_count})
                    </h3>
                    <Table
                      columns={errorColumns}
                      dataSource={importResult.errors}
                      rowKey={(record, index) => `error-${index}`}
                      size="small"
                      scroll={{ x: 800 }}
                      pagination={{
                        showSizeChanger: true,
                        showQuickJumper: false,
                        showTotal: (total, range) => 
                          `Showing ${range[0]} - ${range[1]} of ${total} errors`,
                        pageSizeOptions: ['10', '25', '50'],
                        defaultPageSize: 10,
                      }}
                    />
                  </div>
                )}

                {/* Success Details */}
                {importResult.success_count > 0 && (
                  <div>
                    <h3 className="text-md font-semibold text-green-600 mb-3">
                      <CheckCircleOutlined className="mr-2" />
                      Successfully Imported ({importResult.success_count})
                    </h3>
                    <Table
                      columns={getDynamicSuccessColumns()}
                      dataSource={importResult.success_data}
                      rowKey={(record) => `success-${record.id || Math.random()}`}
                      size="small"
                      scroll={{ x: 1200 }}
                      pagination={{
                        showSizeChanger: true,
                        showQuickJumper: false,
                        showTotal: (total, range) => 
                          `Showing ${range[0]} - ${range[1]} of ${total} records`,
                        pageSizeOptions: ['10', '25', '50'],
                        defaultPageSize: 10,
                      }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                <UploadOutlined style={{ fontSize: '48px', color: '#d1d5db', marginBottom: '16px' }} />
                <p>Import results will appear here after you upload and process a file</p>
                {importType && (
                  <p className="text-sm mt-2">
                    Selected type: <strong>{importType === 'pjp-masters' ? 'PJP Masters' : 'PJP Schedule'}</strong>
                  </p>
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
      <Modal
  title={
    <div className="flex items-center">
      <ExclamationCircleOutlined className="text-red-500 mr-2" />
      <span>Import Error Details</span>
    </div>
  }
  open={errorModalVisible}
  onOk={() => setErrorModalVisible(false)}
  onCancel={() => setErrorModalVisible(false)}
  footer={[
    <Button key="ok" type="primary" danger onClick={() => setErrorModalVisible(false)}>
      Close
    </Button>
  ]}
  centered
  width={800}
>
  <div className="py-4">
    <p className="text-gray-800 mb-3 font-medium">{errorMessage.message}</p>
    
    {errorDetails && (
      <div className="bg-red-50 border border-red-200 rounded p-3 mb-4">
        <p className="text-sm text-red-700 font-medium mb-1">Technical Details:</p>
        <p className="text-sm text-red-600">{errorDetails}</p>
      </div>
    )}

    {errorMessage.data && (
      <div className="mt-4">
        <Divider orientation="left" style={{ margin: '12px 0' }}>
          <span className="text-sm font-medium text-gray-700">Error Data</span>
        </Divider>
        
        {Array.isArray(errorMessage.data) ? (
          // If data is an array
          <div className="max-h-96 overflow-y-auto">
            {errorMessage.data.map((item, index) => (
              <div key={index} className="bg-gray-50 border border-gray-200 rounded p-3 mb-3">
                <p className="text-xs text-gray-500 mb-2">Record {index + 1}</p>
                <pre className="text-xs text-gray-700 whitespace-pre-wrap overflow-x-auto">
                  {JSON.stringify(item, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        ) : typeof errorMessage.data === 'object' ? (
          // If data is an object
          <div className="bg-gray-50 border border-gray-200 rounded p-3 max-h-96 overflow-y-auto">
            <pre className="text-xs text-gray-700 whitespace-pre-wrap overflow-x-auto">
              {JSON.stringify(errorMessage.data, null, 2)}
            </pre>
          </div>
        ) : (
          // If data is a string or other type
          <div className="bg-gray-50 border border-gray-200 rounded p-3">
            <p className="text-sm text-gray-700">{errorMessage.data}</p>
          </div>
        )}
      </div>
    )}
  </div>
</Modal>
    </div>
  );
}