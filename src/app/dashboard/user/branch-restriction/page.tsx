'use client';
import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, Card } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined, EditOutlined, UserOutlined, BankOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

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
  role_id: number;
  role: string;
  branch_id: number;
  branch_name: string;
  branch_code: string;
  territory: string;
  user_type: string;
}

interface Branch {
  id: number;
  code: string;
  name: string;
  address: string;
  territory: string;
  distributor_id: number;
  distributor_code: string;
  distributor: {
    id: number;
    code: string;
    name: string;
    address: string;
  };
}

interface Restriction {
  user_id: number;
  branch_ids: number[];
  user_ids: number[];
  restrict_by_branch: boolean;
  restrict_by_user: boolean;
  can_bypass_restriction: boolean;
}

interface BranchAccessData {
  accessible_branches: Branch[];
  accessible_users: User[];
  restriction: Restriction;
  restriction_access: any[];
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: BranchAccessData;
}

export default function BranchAccessPage() {
  const router = useRouter();
  const [branchAccessData, setBranchAccessData] = useState<BranchAccessData | null>(null);
  const [filteredBranches, setFilteredBranches] = useState<Branch[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'branches' | 'users'>('branches');
  
  // Filter states
  const [territoryFilter, setTerritoryFilter] = useState<string | undefined>();
  const [roleFilter, setRoleFilter] = useState<string | undefined>();

  // Options for dropdowns
  const [territoryOptions, setTerritoryOptions] = useState<string[]>([]);
  const [roleOptions, setRoleOptions] = useState<string[]>([]);

  useEffect(() => {
    const fetchBranchAccess = async () => {
      try {
        setLoading(true);
        
        const response = await apiClient.get<ApiResponse>('/api/v1/branch-access/me');
        
        if (response.data.data) {
          setBranchAccessData(response.data.data);
          setFilteredBranches(response.data.data.accessible_branches || []);
          setFilteredUsers(response.data.data.accessible_users || []);
          
          // Set filter options
          const territories = [...new Set(response.data.data.accessible_branches?.map(branch => branch.territory) || [])];
          const roles = [...new Set(response.data.data.accessible_users?.map(user => user.role) || [])];
          
          setTerritoryOptions(territories.sort());
          setRoleOptions(roles.sort());
        }
      } catch (error) {
        console.error('Error fetching Branch Access:', error);
        setBranchAccessData(null);
        setFilteredBranches([]);
        setFilteredUsers([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchBranchAccess();
  }, []);

  useEffect(() => {
    if (!branchAccessData) return;

    // Filter branches
    let filteredBranchesData = branchAccessData.accessible_branches || [];
    
    if (territoryFilter) {
      filteredBranchesData = filteredBranchesData.filter(branch => branch.territory === territoryFilter);
    }
    
    if (searchTerm && activeTab === 'branches') {
      filteredBranchesData = filteredBranchesData.filter(branch =>
        (branch.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (branch.code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (branch.territory || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (branch.distributor?.name || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredBranches(filteredBranchesData);

    // Filter users
    let filteredUsersData = branchAccessData.accessible_users || [];
    
    if (roleFilter) {
      filteredUsersData = filteredUsersData.filter(user => user.role === roleFilter);
    }
    
    if (searchTerm && activeTab === 'users') {
      filteredUsersData = filteredUsersData.filter(user =>
        (user.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.role || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.branch_name || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredUsers(filteredUsersData);
  }, [searchTerm, territoryFilter, roleFilter, activeTab, branchAccessData]);

  const formatDateTime = (dateTimeString: string) => {
    if (!dateTimeString) return '-';
    const date = new Date(dateTimeString);
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTerritoryTag = (territory: string) => {
    const colors = ['blue', 'green', 'orange', 'red', 'purple', 'cyan', 'magenta', 'gold'];
    const colorIndex = territory.length % colors.length;
    return <Tag color={colors[colorIndex]}>{territory}</Tag>;
  };

  const getRoleTag = (role: string) => {
    const roleColors: { [key: string]: string } = {
      'Admin': 'red',
      'Sales': 'blue',
      'Manager': 'green',
      'Supervisor': 'orange',
      'User Restriction': 'purple'
    };
    
    return <Tag color={roleColors[role] || 'default'}>{role}</Tag>;
  };

  const branchColumns: any[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: '8%',
      render: (id: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {id}
        </span>
      ),
    },
    {
      title: 'Branch Code',
      dataIndex: 'code',
      key: 'code',
      width: '15%',
      render: (code: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {code}
        </span>
      ),
    },
    {
      title: 'Branch Name',
      dataIndex: 'name',
      key: 'name',
      width: '25%',
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {name}
        </span>
      ),
    },
    {
      title: 'Territory',
      dataIndex: 'territory',
      key: 'territory',
      width: '15%',
      render: (territory: string) => getTerritoryTag(territory),
    },
    {
      title: 'Distributor',
      dataIndex: 'distributor',
      key: 'distributor',
      width: '20%',
      render: (distributor: any) => (
        <span style={{ color: '#6B7280', fontSize: '14px' }}>
          {distributor?.name || '-'}
        </span>
      ),
    },
    {
      title: 'Address',
      dataIndex: 'address',
      key: 'address',
      width: '25%',
      render: (address: string) => (
        <span style={{ color: '#6B7280', fontSize: '12px' }}>
          {address || '-'}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: '10%',
      render: (_: any, record: Branch) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            className="text-blue-600 hover:text-blue-800"
            onClick={() => {
              console.log('View Branch:', record);
            }}
          />
        </Space>
      ),
    },
  ];

  const userColumns: any[] = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: '8%',
      render: (id: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {id}
        </span>
      ),
    },
    {
      title: 'User Code',
      dataIndex: 'code',
      key: 'code',
      width: '12%',
      render: (code: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {code}
        </span>
      ),
    },
    {
      title: 'Full Name',
      dataIndex: 'full_name',
      key: 'full_name',
      width: '20%',
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {name}
        </span>
      ),
    },
    {
      title: 'Username',
      dataIndex: 'username',
      key: 'username',
      width: '15%',
      render: (username: string) => (
        <span style={{ color: '#6B7280', fontSize: '14px' }}>
          {username}
        </span>
      ),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      width: '20%',
      render: (email: string) => (
        <span style={{ color: '#6B7280', fontSize: '14px' }}>
          {email}
        </span>
      ),
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      width: '12%',
      render: (role: string) => getRoleTag(role),
    },
    {
      title: 'Branch',
      dataIndex: 'branch_name',
      key: 'branch_name',
      width: '15%',
      render: (branchName: string) => (
        <span style={{ color: '#6B7280', fontSize: '12px' }}>
          {branchName || '-'}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: '8%',
      render: (_: any, record: User) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            className="text-blue-600 hover:text-blue-800"
            onClick={() => {
              console.log('View User:', record);
            }}
          />
        </Space>
      ),
    },
  ];

  const handleClearFilters = () => {
    setTerritoryFilter(undefined);
    setRoleFilter(undefined);
    setSearchTerm('');
  };

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button 
                type="text" 
                icon={<LeftOutlined />}
                className="flex items-center text-gray-600 hover:text-gray-800"
                style={{ fontSize: '14px' }}
                onClick={() => router.push('/dashboard')}
              >
                Back
              </Button>
              <h1 className="text-2xl font-semibold text-gray-800">My Branch Access</h1>
            </div>
            <Button
              type="primary"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => router.push('/dashboard/user/branch-restriction/add-branch-restriction')}
            >
              Assign New Access
            </Button>
          </div>

          {/* Restriction Info Card */}
          {branchAccessData?.restriction && (
            <Card className="mb-6 bg-blue-50 border border-blue-200">
              <div className="text-sm">
                <h3 className="font-medium mb-3 text-blue-800">Access Restrictions</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white p-3 rounded border">
                    <div className="text-blue-600 font-medium">Branch Restriction</div>
                    <div className="text-blue-800 text-lg font-bold">
                      {branchAccessData.restriction.restrict_by_branch ? 'Enabled' : 'Disabled'}
                    </div>
                  </div>
                  <div className="bg-white p-3 rounded border">
                    <div className="text-blue-600 font-medium">User Restriction</div>
                    <div className="text-blue-800 text-lg font-bold">
                      {branchAccessData.restriction.restrict_by_user ? 'Enabled' : 'Disabled'}
                    </div>
                  </div>
                  <div className="bg-white p-3 rounded border">
                    <div className="text-blue-600 font-medium">Can Bypass</div>
                    <div className="text-blue-800 text-lg font-bold">
                      {branchAccessData.restriction.can_bypass_restriction ? 'Yes' : 'No'}
                    </div>
                  </div>
                  <div className="bg-white p-3 rounded border">
                    <div className="text-blue-600 font-medium">User ID</div>
                    <div className="text-blue-800 text-lg font-bold">
                      {branchAccessData.restriction.user_id}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Tab Buttons */}
          <div className="flex gap-2 mb-6">
            <Button
              type={activeTab === 'branches' ? 'primary' : 'default'}
              icon={<BankOutlined />}
              onClick={() => setActiveTab('branches')}
              className={activeTab === 'branches' ? 'bg-blue-600' : ''}
            >
              Accessible Branches ({filteredBranches.length})
            </Button>
            <Button
              type={activeTab === 'users' ? 'primary' : 'default'}
              icon={<UserOutlined />}
              onClick={() => setActiveTab('users')}
              className={activeTab === 'users' ? 'bg-blue-600' : ''}
            >
              Accessible Users ({filteredUsers.length})
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Input
                placeholder={`Search ${activeTab}...`}
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                }}
              />
              
              {activeTab === 'branches' ? (
                <Select
                  placeholder="Select Territory"
                  value={territoryFilter}
                  onChange={setTerritoryFilter}
                  allowClear
                  style={{ height: '36px' }}
                  showSearch
                  optionFilterProp="children"
                >
                  {territoryOptions.map(territory => (
                    <Option key={territory} value={territory}>
                      {territory}
                    </Option>
                  ))}
                </Select>
              ) : (
                <Select
                  placeholder="Select Role"
                  value={roleFilter}
                  onChange={setRoleFilter}
                  allowClear
                  style={{ height: '36px' }}
                  showSearch
                  optionFilterProp="children"
                >
                  {roleOptions.map(role => (
                    <Option key={role} value={role}>
                      {role}
                    </Option>
                  ))}
                </Select>
              )}

              <div></div>

              <Button
                type="default"
                onClick={handleClearFilters}
                style={{ height: '36px' }}
              >
                Clear Filters
              </Button>
            </div>

            <div className="flex justify-between items-center mb-4">
              <div></div>
              
              <div className="text-sm text-gray-500">
                Showing {activeTab === 'branches' ? filteredBranches.length : filteredUsers.length} records
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Accessible Branches</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {branchAccessData?.accessible_branches?.length || 0}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Accessible Users</div>
                <div className="text-green-800 text-2xl font-bold">
                  {branchAccessData?.accessible_users?.length || 0}
                </div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                <div className="text-orange-600 text-sm font-medium">Territories</div>
                <div className="text-orange-800 text-2xl font-bold">
                  {territoryOptions.length}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-600 text-sm font-medium">User Roles</div>
                <div className="text-purple-800 text-2xl font-bold">
                  {roleOptions.length}
                </div>
              </div>
            </div>

            {/* Table */}
            {activeTab === 'branches' ? (
              <Table<Branch>
                columns={branchColumns}
                dataSource={filteredBranches}
                loading={loading}
                rowKey="id"
                size="middle"
                scroll={{ x: 1000 }}
                pagination={{
                  showSizeChanger: true,
                  showQuickJumper: false,
                  showTotal: (total, range) => 
                    `Showing ${range[0]} - ${range[1]} of ${total}`,
                  pageSizeOptions: ['10', '25', '50', '100'],
                  defaultPageSize: 10,
                  className: "custom-pagination",
                }}
                className="ant-table-custom"
                style={{ fontSize: '14px' }}
              />
            ) : (
              <Table<User>
                columns={userColumns}
                dataSource={filteredUsers}
                loading={loading}
                rowKey="id"
                size="middle"
                scroll={{ x: 1000 }}
                pagination={{
                  showSizeChanger: true,
                  showQuickJumper: false,
                  showTotal: (total, range) => 
                    `Showing ${range[0]} - ${range[1]} of ${total}`,
                  pageSizeOptions: ['10', '25', '50', '100'],
                  defaultPageSize: 10,
                  className: "custom-pagination",
                }}
                className="ant-table-custom"
                style={{ fontSize: '14px' }}
              />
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