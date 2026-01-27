'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, Form, message, Popconfirm, Switch } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined, SaveOutlined, CloseOutlined, PlusOutlined, CheckOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface MasterSetting {
  id: number;
  initial: string;
  setting_key: string;
  setting_value: string;
  setting_type: string;
  description: string;
  is_encrypted: boolean;
  is_active: boolean;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
  isEditing?: boolean;
  isNew?: boolean;
}

interface ApiResponse {
  code: number;
  data: MasterSetting[];
  message: string;
  status: string;
}

export default function MasterSettingsPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [masterSettings, setMasterSettings] = useState<MasterSetting[]>([]);
  const [filteredMasterSettings, setFilteredMasterSettings] = useState<MasterSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [editingKey, setEditingKey] = useState<string>('');
  const [isAddingNew, setIsAddingNew] = useState(false);

  const isEditing = (record: MasterSetting) => record.id.toString() === editingKey;

  // Fetch master settings
  useEffect(() => {
    const fetchMasterSettings = async () => {
      try {
        const response = await apiClient.get<ApiResponse>('/api/v1/master-settings');
        if (response.data.data.length > 0) {
          setMasterSettings(response.data.data);
          setFilteredMasterSettings(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching master settings:', error);
        message.error('Failed to fetch master settings');
      } finally {
        setLoading(false);
      }
    };

    fetchMasterSettings();
  }, []);

  // Filter effect
  useEffect(() => {
    let filtered = masterSettings.filter(setting =>
      (setting.setting_key || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (setting.initial || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (statusFilter && statusFilter !== 'Status') {
      if (statusFilter === 'Active') {
        filtered = filtered.filter(setting => setting.is_active === true && setting.deleted_at === null);
      } else if (statusFilter === 'Inactive') {
        filtered = filtered.filter(setting => setting.is_active === false || setting.deleted_at !== null);
      }
    }

    setFilteredMasterSettings(filtered);
  }, [searchTerm, masterSettings, statusFilter]);

  // Add new row
  const handleAddNew = () => {
    if (editingKey !== '' || isAddingNew) {
      message.warning('Please save or cancel the current editing row first');
      return;
    }
    
    const newSetting: MasterSetting = {
      id: Date.now(), // temporary ID
      initial: '',
      setting_key: '',
      setting_value: '',
      setting_type: 'config', // default value
      description: '', // default value
      is_encrypted: false, // default value
      is_active: true,
      created_at: '',
      created_by: 0,
      updated_at: '',
      updated_by: 0,
      deleted_at: null,
      deleted_by: null,
      isNew: true
    };

    setFilteredMasterSettings([newSetting, ...filteredMasterSettings]);
    setEditingKey(newSetting.id.toString());
    setIsAddingNew(true);
    form.setFieldsValue(newSetting);
  };

  // Edit existing row
  const handleEdit = (record: MasterSetting) => {
    if (editingKey !== '') {
      message.warning('Please save or cancel the current editing row first');
      return;
    }
    
    form.setFieldsValue(record);
    setEditingKey(record.id.toString());
  };

  // Cancel editing
  const handleCancel = () => {
    if (isAddingNew) {
      setFilteredMasterSettings(filteredMasterSettings.filter(item => !item.isNew));
      setIsAddingNew(false);
    }
    setEditingKey('');
    form.resetFields();
  };

  // Save changes
  const handleSave = async (id: number) => {
    try {
      const row = await form.validateFields();
      const newData = [...filteredMasterSettings];
      const index = newData.findIndex(item => id === item.id);

      if (index > -1) {
        const item = newData[index];
        const updatedItem = { ...item, ...row };

        if (isAddingNew) {
          // Create new setting
          try {
            const response = await apiClient.post('/api/v1/master-settings', {
              initial: updatedItem.initial,
              setting_key: updatedItem.setting_key,
              setting_value: updatedItem.setting_value,
              setting_type: updatedItem.setting_type || 'config',
              description: updatedItem.description || '',
              is_encrypted: updatedItem.is_encrypted || false,
              is_active: updatedItem.is_active
            });

            if (response.data.code === 200 || response.data.code === 201) {
              message.success('Master setting created successfully');
              // Refresh the data
              const fetchResponse = await apiClient.get<ApiResponse>('/api/v1/master-settings');
              setMasterSettings(fetchResponse.data.data);
              setFilteredMasterSettings(fetchResponse.data.data);
            }
          } catch (error) {
            console.error('Error creating master setting:', error);
            message.error('Failed to create master setting');
            return;
          }
        } else {
          // Update existing setting
          try {
            const response = await apiClient.put(`/api/v1/master-settings/${id}`, {
              initial: updatedItem.initial,
              setting_key: updatedItem.setting_key,
              setting_value: updatedItem.setting_value,
              setting_type: updatedItem.setting_type,
              description: updatedItem.description,
              is_encrypted: updatedItem.is_encrypted,
              is_active: updatedItem.is_active
            });

            if (response.data.code === 200) {
              message.success('Master setting updated successfully');
              // Update local data
              newData.splice(index, 1, updatedItem);
              setFilteredMasterSettings(newData);
              setMasterSettings(prevSettings => 
                prevSettings.map(setting => 
                  setting.id === id ? updatedItem : setting
                )
              );
            }
          } catch (error) {
            console.error('Error updating master setting:', error);
            message.error('Failed to update master setting');
            return;
          }
        }

        setEditingKey('');
        setIsAddingNew(false);
      }
    } catch (errInfo) {
      console.log('Validate Failed:', errInfo);
    }
  };

  // Delete setting
  const handleDelete = async (id: number) => {
    try {
      const response = await apiClient.delete(`/api/v1/master-settings/${id}`);
      
      if (response.data.code === 200) {
        message.success('Master setting deleted successfully');
        setMasterSettings(prevSettings => prevSettings.filter(setting => setting.id !== id));
        setFilteredMasterSettings(prevSettings => prevSettings.filter(setting => setting.id !== id));
      }
    } catch (error) {
      console.error('Error deleting master setting:', error);
      message.error('Failed to delete master setting');
    }
  };

  const EditableCell = ({ 
    editing, 
    dataIndex, 
    title, 
    inputType, 
    record, 
    index, 
    children, 
    ...restProps 
  }: any) => {
    let inputNode;
    
    if (inputType === 'switch') {
      inputNode = <Switch />;
    } else {
      inputNode = <Input />;
    }

    return (
      <td {...restProps}>
        {editing ? (
          <Form.Item
            name={dataIndex}
            style={{ margin: 0 }}
            rules={[
              {
                required: ['initial', 'setting_key'].includes(dataIndex),
                message: `Please input ${title}!`,
              },
            ]}
          >
            {inputNode}
          </Form.Item>
        ) : (
          children
        )}
      </td>
    );
  };

  const columns = [
    {
      title: 'Initial',
      dataIndex: 'initial',
      key: 'initial',
      width: '15%',
      editable: true,
      render: (initial: string, record: MasterSetting) => {
        const editable = isEditing(record);
        return editable ? null : (
          <Tag color="blue" style={{ fontSize: '12px' }}>{initial}</Tag>
        );
      },
    },
    {
      title: 'Setting Key',
      dataIndex: 'setting_key',
      key: 'setting_key',
      width: '30%',
      editable: true,
      render: (setting_key: string, record: MasterSetting) => {
        const editable = isEditing(record);
        return editable ? null : (
          <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{setting_key}</span>
        );
      },
    },
    {
      title: 'Setting Value',
      dataIndex: 'setting_value',
      key: 'setting_value',
      width: '35%',
      editable: true,
      render: (setting_value: string, record: MasterSetting) => {
        const editable = isEditing(record);
        return editable ? null : (
          <span style={{ color: '#374151', fontSize: '14px' }}>{setting_value}</span>
        );
      },
    },
    {
      title: 'Active',
      dataIndex: 'is_active',
      key: 'is_active',
      width: '10%',
      editable: true,
      render: (is_active: boolean, record: MasterSetting) => {
        const editable = isEditing(record);
        if (editable) return null;
        
        const isActiveStatus = is_active && record.deleted_at === null;
        return (
          <span 
            style={{ 
              color: isActiveStatus ? '#16a34a' : '#dc2626', 
              fontSize: '14px',
              fontWeight: '500'
            }}
          >
            {isActiveStatus ? 'Active' : 'Inactive'}
          </span>
        );
      },
    },
    {
      title: 'Action',
      key: 'action',
      width: '10%',
      render: (_: any, record: MasterSetting) => {
        const editable = isEditing(record);
        return editable ? (
          <Space size="small">
            <Button 
              type="text"
              icon={<SaveOutlined style={{ fontSize: '14px' }} />}
              onClick={() => handleSave(record.id)}
              style={{ 
                color: '#52c41a', 
                fontSize: '14px',
                padding: '4px 8px',
                height: '28px',
                minWidth: '28px'
              }}
              className="hover:bg-green-50 flex items-center justify-center"
              title="Save"
            />
            <Button 
              type="text"
              icon={<CloseOutlined style={{ fontSize: '14px' }} />}
              onClick={handleCancel}
              style={{ 
                color: '#ff4d4f', 
                fontSize: '14px',
                padding: '4px 8px',
                height: '28px',
                minWidth: '28px'
              }}
              className="hover:bg-red-50 flex items-center justify-center"
              title="Cancel"
            />
          </Space>
        ) : (
          <Space size="small">
            <Button 
              type="text"
              icon={<EditOutlined style={{ fontSize: '14px' }} />}
              onClick={() => handleEdit(record)}
              disabled={editingKey !== ''}
              style={{ 
                color: '#1890ff', 
                fontSize: '14px',
                padding: '4px 8px',
                height: '28px',
                minWidth: '28px'
              }}
              className="hover:bg-blue-50 flex items-center justify-center"
              title="Edit Setting"
            />
            <Popconfirm
              title="Are you sure you want to delete this setting?"
              onConfirm={() => handleDelete(record.id)}
              okText="Yes"
              cancelText="No"
              disabled={editingKey !== ''}
            >
              <Button 
                type="text"
                icon={<DeleteOutlined style={{ fontSize: '14px' }} />}
                disabled={editingKey !== ''}
                style={{ 
                  color: '#ff4d4f', 
                  fontSize: '14px',
                  padding: '4px 8px',
                  height: '28px',
                  minWidth: '28px'
                }}
                className="hover:bg-red-50 flex items-center justify-center"
                title="Delete Setting"
              />
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  const mergedColumns = columns.map(col => {
    if (!col.editable) {
      return col;
    }
    return {
      ...col,
      onCell: (record: MasterSetting) => ({
        record,
        inputType: col.dataIndex === 'is_active' ? 'switch' : 'text',
        dataIndex: col.dataIndex,
        title: col.title,
        editing: isEditing(record),
      }),
    };
  });

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen overflow-hidden">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        <main className="flex-1 overflow-auto p-6 pt-23">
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
            
            <Button 
              type="primary"
              icon={<PlusOutlined />}
              style={{ 
                backgroundColor: '#F97316', 
                borderColor: '#F97316',
                fontSize: '14px',
                fontWeight: '500',
                height: '36px',
                borderRadius: '6px'
              }}
              className="hover:bg-orange-600"
              onClick={handleAddNew}
              disabled={editingKey !== ''}
            >
              Add New Row
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search Master Settings"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                disabled={editingKey !== ''}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '300px'
                }}
              />
              
              <Select
                value={statusFilter || 'Status'}
                onChange={setStatusFilter}
                disabled={editingKey !== ''}
                style={{ 
                  width: 140,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Status">Status</Option>
                <Option value="Active">Active</Option>
                <Option value="Inactive">Inactive</Option>
              </Select>
            </div>

            {/* Table */}
            <div className="w-full">
              <Form form={form} component={false}>
                <Table
                  components={{
                    body: {
                      cell: EditableCell,
                    },
                  }}
                  bordered
                  columns={mergedColumns}
                  dataSource={filteredMasterSettings}
                  loading={loading}
                  rowKey="id"
                  size="middle"
                  scroll={{ y: 400 }}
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
                  rowClassName={() => 'editable-row'}
                />
              </Form>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>

      {/* Custom CSS for table */}
      <style jsx global>{`
        .ant-table-custom {
          width: 100%;
        }
        
        .ant-table-custom .ant-table-tbody > tr > td {
          word-break: break-word;
          white-space: normal;
          vertical-align: top;
          padding: 12px 8px;
        }
        
        .ant-table-custom .ant-table-tbody > tr.editable-row > td {
          white-space: normal;
          overflow: visible;
          vertical-align: top;
        }
        
        .ant-table-custom .ant-table-thead > tr > th {
          white-space: nowrap;
          font-weight: 600;
        }
        
        /* Vertical scrollbar only */
        .ant-table-custom .ant-table-body::-webkit-scrollbar {
          width: 8px;
        }
        
        .ant-table-custom .ant-table-body::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 4px;
        }
        
        .ant-table-custom .ant-table-body::-webkit-scrollbar-thumb {
          background: #c1c1c1;
          border-radius: 4px;
        }
        
        .ant-table-custom .ant-table-body::-webkit-scrollbar-thumb:hover {
          background: #a8a8a8;
        }
      `}</style>
    </div>
  );
}