'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Modal, message } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import  exportCustomersToExcel  from '@/app/components/exportCustomerExcel/exportCustomerExcel';
import { DownloadOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';

const { Option } = Select;

interface User {
  id: number;
  territory: string;
  address: string;
  name: string;
  code: string;
  disable: boolean;
  customer_mapping: string;
  branch : {
    id: number;
    code: string;
    name: string;
    address: string;
  };
  customer_coverages: any[];
}

interface ApiResponse {
  pagination: {
    page: number;
    limit: number;
    total_pages: number;
    total: number;
  };
  total: number;
  code: number;
  data: User[];
  message: string;
  status: string;
}

type Branch = {
  id: number;
  code: string;
  name: string;
  address: string;
  territory: string;
  distributor_id: number;
  distributor_code: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
  distributor: {
    id: number;
    code: string;
    name: string;
    address: string;
    created_at: string;
    created_by: number;
    updated_at: string;
    updated_by: number;
    deleted_at: string | null;
  };
};

type BranchResponse = {
  code: number;
  status: string;
  message: string;
  data: Branch[];
};

interface Salesman {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
  updated_at: string;
  full_name: string;
}

interface ApiResponseSalesman {
  code: number;
  status: string;
  message: string;
  data: Salesman[]
}


export default function CustomerListPage() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchName, setSearchName] = useState('');
  const [searchCode, setSearchCode] = useState('');
  const [territoryFilter, setTerritoryFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [branchId] = useState(null); // Set your branch ID here
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [total, setTotal] = useState<number>(0);
  const [totalpages, setTotalPages] = useState<number>(0);
  const [branch, setBranch] = useState<Branch[]>([]);
  const [salesman, setSalesman] = useState<Salesman[]>([]);
  
  // Debounce timeout for search
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);


const fetchAllCustomersForExport = async () => {
  try {
    const params = new URLSearchParams();
    
    // Jangan tambahkan page dan limit untuk get all data
    // atau bisa set limit yang sangat besar
    params.append('999999', '999999'); // atau tanpa limit jika API support
    
    // Tambahkan filter yang aktif saja
    if (searchName.trim()) {
      params.append('name', searchName.trim());
    }
    
    if (searchCode.trim()) {
      params.append('code', searchCode.trim());
    }
    
    if (territoryFilter && territoryFilter !== 'All Branch') {
      params.append('branch_id', territoryFilter);
    }

    
    if (statusFilter && statusFilter !== 'All Status') {
      params.append('status', statusFilter.toLowerCase());
    }
    
    const url = `/api/v1/customers?${params.toString()}`;
    const response = await apiClient.get<ApiResponse>(url);
    
    if (response.data.status === 'success') {
      return response.data.data || [];
    }
    return [];
  } catch (error) {
    console.error('Error fetching all customers:', error);
    throw error;
  }
};

// Update handleExportExcel function
const handleExportExcel = async () => {
  try {
    message.loading('Preparing data for export...', 0);
    
    // Fetch semua data berdasarkan filter yang aktif
    const allCustomers = await fetchAllCustomersForExport();
    
    message.destroy();
    
    if (allCustomers.length === 0) {
      message.warning('No data to export');
      return;
    }
    
    const excelData = allCustomers.map((customer, index) => ({
      'No': index + 1,
      'Customer Code': customer.customer_mapping || '-',
      'Customer Name': customer.name || '-',
      'Branch Name': customer.branch?.name || '-',
      'Address': customer.address || '-',
      'Status': customer.disable ? 'Inactive' : 'Active',
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Customers');
    
    // Generate filename dengan info filter
    let filename = 'Customer_List';
    if (searchName) filename += `_Name-${searchName}`;
    if (searchCode) filename += `_Code-${searchCode}`;
    if (territoryFilter && territoryFilter !== 'All Branch') {
      const branchName = branch.find(b => b.id.toString() === territoryFilter)?.name || 'Branch';
      filename += `_${branchName}`;
    }
    filename += `_${new Date().toISOString().split('T')[0]}.xlsx`;
    
    XLSX.writeFile(workbook, filename);
    
    message.success(`Successfully exported ${allCustomers.length} customers`);
  } catch (error) {
    console.error('Error:', error);
    message.error('Failed to export Excel file');
  }
};

  useEffect(() => {
    fetchUsers();
    fetchbranch();
  }, [currentPage, pageSize]);

  // Debounced search effect
  useEffect(() => {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    const timeout = setTimeout(() => {
      if (searchName || searchCode) {
        setCurrentPage(1); // Reset to first page when searching
        fetchUsers(1, pageSize);
      } else if (!searchName && !searchCode) {
        // If search is cleared, fetch all users
        setCurrentPage(1);
        fetchUsers(1, pageSize);
      }
    }, 500); // 500ms debounce

    setSearchTimeout(timeout);

    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [searchName, searchCode]);

  useEffect(() => {
    const fetchCalls = async () => {
      try {
        const response = await apiClient.get<ApiResponseSalesman>('/api/v1/users')
        if (response.data.data) {
          setSalesman(response.data.data);

        }
      } catch (error) {
        console.error('Error fetching calls:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCalls();
  }, []);

  // Effect for filter changes (non-search filters)
  useEffect(() => {
    setCurrentPage(1);
    fetchUsers(1, pageSize);
  }, [statusFilter, territoryFilter]);

  const buildApiUrl = (page = currentPage, limit = pageSize) => {
    const params = new URLSearchParams();
    
    // Always include pagination and branch_id
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    // params.append('branch_id', branchId.toString());
    
    // Add search parameters only if they have values
    if (searchName.trim()) {
      params.append('name', searchName.trim());
    }
    
    if (searchCode.trim()) {
      params.append('code', searchCode.trim());
    }
    
    if (territoryFilter && territoryFilter !== 'All Branch') {
      params.append('branch_id', territoryFilter);
      // params.delete('page', page.toString());
      // params.delete('limit', limit.toString());
    }


    
    if (statusFilter && statusFilter !== 'All Status') {
      params.append('status', statusFilter.toLowerCase());
    }
    
    return `/api/v1/customers?${params.toString()}`;
  };

  const fetchUsers = async (page = currentPage, limit = pageSize) => {
    try {
      setLoading(true);
      const url = buildApiUrl(page, limit);
      console.log('Fetching from URL:', url); // For debugging
      
      const response = await apiClient.get<ApiResponse>(url);
      
      if (response.data.status === 'success') {
        setUsers(response.data.data || []);
        setTotal(response.data.pagination.total);
      } else {
        message.error(response.data.message || 'Failed to fetch customers');
        setUsers([]);
        setTotal(0);
      }
    } catch (error: any) {
      console.error('Error fetching users:', error);
      if (error.response?.status === 404) {
        // Handle no data found
        setUsers([]);
        setTotal(0);
      } else {
        message.error('Failed to fetch customers');
        setUsers([]);
        setTotal(0);
        setTotalPages(0);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchbranch = async () => {
    try {
      setLoading(true)
      const response = await apiClient.get<BranchResponse>('/api/v1/branches')
      if (response.data.data) {
        setBranch(response.data.data || "nothing data to get")
      } 
    } catch (error) {
      console.error("errro fetching branch" , error)
    } finally {
      setLoading(false)
    }
  }

  const handleEditUser = (userId: number) => {
    console.log('Edit user clicked, navigating to:', `/dashboard/customer/customer-list/edit-customer/${userId}`);
    router.push(`/dashboard/customer/customer-list/edit-customer/${userId}`);
  };

  const handleDeleteUser = (user: User) => {
    console.log('Delete button clicked for user:', user);
    setUserToDelete(user);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    
    console.log('Delete confirmed for user ID:', userToDelete.id);
    try {
      const response = await apiClient.delete(`/api/v1/customers/${userToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success('Customer deleted successfully');
        fetchUsers();
      } else {
        message.error(response.data.message || 'Failed to delete customer');
      }
    } catch (error: any) {
      console.error('Error deleting customer:', error);
      if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else {
        message.error('Failed to delete customer');
      }
    } finally {
      setDeleteModalVisible(false);
      setUserToDelete(null);
    }
  };

  const cancelDelete = () => {
    console.log('Delete cancelled');
    setDeleteModalVisible(false);
    setUserToDelete(null);
  };

  const handlePaginationChange = (page: number, pageSize: number) => {
    setCurrentPage(page);
    setPageSize(pageSize);
    fetchUsers(page, pageSize);
  };

  const clearFilters = () => {
    setSearchName('');
    setSearchCode('');
    setTerritoryFilter('');
    setStatusFilter('');
    setCurrentPage(1);
  };

  const columns = [
    {
      title: 'Customer Code',
      dataIndex: 'customer_mapping',
      key: 'code',
      width: '15%',
      render: (code: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {code || '-'}
        </span>
      ),
    },
    {
      title: 'Customer Name',
      dataIndex: 'name',
      key: 'name',
      width: '20%',
      render: (name: string, record: User) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {name || record.id}
        </span>
      ),
    },
{
  title: 'Branch Name',
  dataIndex: 'branch',
  key: 'branch_name',
  width: '15%',
  render: (branch: { id: number; code: string; name: string; address: string }) => (
    <span style={{ color: '#374151', fontSize: '14px' }}>
      {branch?.name || '-'}
    </span>
  ),
},

    {
      title: 'Address',
      dataIndex: 'address',
      key: 'address',
      width: '20%',
      render: (address: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {address || '-'}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'disable',
      key: 'disable',
      width: '10%',
      render: (disable: boolean) => (
        <span style={{ 
          color: !disable ? '#059669' : '#DC2626', 
          fontSize: '14px',
          fontWeight: '500'
        }}>
          {!disable ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '10%',
      render: (_: any, record: User) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for user:', record.id);
              handleEditUser(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Customer"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for user:', record.id);
              handleDeleteUser(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Customer"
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
        
        {/* Main content với padding top để tránh navbar */}
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6">
  {/* Tombol Back di kiri */}
  <Button 
    type="text" 
    icon={<LeftOutlined />}
    className="flex items-center text-gray-600 hover:text-gray-800"
    style={{ fontSize: '14px' }}
    onClick={() => router.push('/dashboard')}
  >
    Back
  </Button>

  {/* Tombol Add Customer + Export Excel di kanan */}
  <div className="flex items-center gap-3">
    <Button 
      icon={<DownloadOutlined />}
      onClick={handleExportExcel}
      style={{ 
        backgroundColor: '#10B981', 
        borderColor: '#10B981',
        color: 'white',
        fontSize: '14px',
        fontWeight: '500',
        height: '36px',
        borderRadius: '6px'
      }}
      className="hover:bg-green-600"
    >
      Export Excel
    </Button>

    <Button 
      type="primary"
      style={{ 
        backgroundColor: '#F97316', 
        borderColor: '#F97316',
        fontSize: '14px',
        fontWeight: '500',
        height: '36px',
        borderRadius: '6px',
      }}
      className="hover:bg-orange-600"
      onClick={() => router.push('/dashboard/customer/customer-list/add-customer')}
    >
      Add New Customer
    </Button>
  </div>
</div>


          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6 flex-wrap">
              <Input
                placeholder="Search by Customer Name"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '250px'
                }}
              />
              
              <Input
                placeholder="Search by Customer Code"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '250px'
                }}
              />
              
              <Select
                value={territoryFilter || 'All Branch'}
                onChange={setTerritoryFilter}
                style={{ 
                  width: 180,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                {branch.map(branchs => 
                  <Option key={branchs.id} value={branchs.id}>
                  {branchs.code ? `${branchs.code} - ${branchs.name}` : branchs.name}
                  </Option>
                )}
              </Select>

            
              <Button 
                type="default"
                onClick={clearFilters}
                style={{ 
                  height: '36px',
                  borderRadius: '6px'
                }}
              >
                Clear Filters
              </Button>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={users}
              loading={loading}
              rowKey="id"
              size="middle"
              pagination={{
                current: currentPage,
                pageSize: pageSize,
                total: total,
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50'],
                onChange: handlePaginationChange,
                onShowSizeChange: handlePaginationChange,
                className: "custom-pagination",
                itemRender: (current, type, originalElement) => {
                  if (type === 'page') {
                    return (
                      <Button
                        size="small"
                        type={current === currentPage ? "primary" : "default"}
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
          </div>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>

      {/* Custom Delete Modal */}
      <Modal
        title="Delete Customer"
        open={deleteModalVisible}
        onOk={confirmDelete}
        onCancel={cancelDelete}
        okText="Delete"
        cancelText="Cancel"
        okType="danger"
        centered
      >
        <p>
          Are you sure you want to delete "{userToDelete?.name || userToDelete?.code || userToDelete?.id}"? 
          <br />
          <strong>This action cannot be undone.</strong>
        </p>
      </Modal>
    </div>
  );
}

function setTotalPages(arg0: number) {
  throw new Error('Function not implemented.');
}
