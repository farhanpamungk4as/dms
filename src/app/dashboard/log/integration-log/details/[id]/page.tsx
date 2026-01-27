'use client';

import { useState, useEffect } from 'react';
import { Card, Button, Tag, Descriptions, Typography, Alert, Spin, message } from 'antd';
import { LeftOutlined, ReloadOutlined, CopyOutlined } from '@ant-design/icons';
import { useRouter, useParams } from "next/navigation";
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';

const { Title, Text } = Typography;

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

interface ApiResponse {
  code: number;
  data: IntegrationLog;
  message: string;
  status: string;
}

export default function IntegrationLogDetailPage() {
  const router = useRouter();
  const params = useParams();
  const logId = params.id as string;
  
  const [integrationLog, setIntegrationLog] = useState<IntegrationLog | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLogDetail = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get<ApiResponse>(
        `/api/v1/integration-logs/${logId}`
      );
      setIntegrationLog(response.data.data);
    } catch (error) {
      console.error('Error fetching integration log detail:', error);
      message.error('Failed to fetch integration log details');
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = async () => {
    if (!integrationLog) return;
    
    try {
      await apiClient.post(`/api/v1/integration-logs/${logId}/retry`);
      message.success('Integration log retry initiated successfully');
      // Refresh the data after retry
      fetchLogDetail();
    } catch (error) {
      console.error('Error retrying integration log:', error);
      message.error('Failed to retry integration log');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    message.success('Copied to clipboard');
  };

  // Extract status code from response payload
  const getStatusCodeFromResponse = (responsePayload: string | null): string | null => {
    if (!responsePayload) return null;
    
    try {
      const parsed = JSON.parse(responsePayload);
      return parsed.statusCode ? parsed.statusCode.toString() : null;
    } catch (error) {
      console.error('Error parsing response payload:', error);
      return null;
    }
  };

  // Get the display code - prioritize response payload statusCode, then fall back to log.code
  const getDisplayCode = (log: IntegrationLog): string => {
    const responseStatusCode = getStatusCodeFromResponse(log.response_payload);
    return responseStatusCode || log.code || '-';
  };

  // Get status based on statusCode from response payload or original status
  const getAdjustedStatus = (log: IntegrationLog): string => {
    const responseStatusCode = getStatusCodeFromResponse(log.response_payload);
    
    if (responseStatusCode) {
      const statusCode = parseInt(responseStatusCode);
      
      // Adjust status based on HTTP status codes
      if (statusCode >= 200 && statusCode < 300) {
        return 'success';
      } else if (statusCode >= 400 && statusCode < 500) {
        return 'failed';
      } else if (statusCode >= 500) {
        return 'error';
      } else if (statusCode >= 300 && statusCode < 400) {
        return 'redirect';
      }
    }
    
    // Fall back to original status
    return log.status;
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'success':
        return 'green';
      case 'failed':
      case 'error':
        return 'red';
      case 'pending':
        return 'orange';
      case 'retrying':
        return 'blue';
      case 'redirect':
        return 'yellow';
      default:
        return 'default';
    }
  };

  useEffect(() => {
    if (logId) {
      fetchLogDetail();
    }
  }, [logId]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatJson = (jsonString: string) => {
    try {
      const parsed = JSON.parse(jsonString);
      return JSON.stringify(parsed, null, 2);
    } catch (error) {
      return jsonString;
    }
  };

  if (loading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23 flex items-center justify-center">
            <Spin size="large" />
          </main>
        </div>
      </div>
    );
  }

  if (!integrationLog) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <Alert
              message="Integration Log Not Found"
              description="The requested integration log could not be found."
              type="error"
              showIcon
            />
          </main>
        </div>
      </div>
    );
  }

  const adjustedStatus = getAdjustedStatus(integrationLog);
  const displayCode = getDisplayCode(integrationLog);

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
              onClick={() => router.push('/dashboard/log/integration-log')}
            >
              Back to Integration Logs
            </Button>
            
            <div className="flex items-center gap-4">
              <Title level={2} className="text-gray-900 mb-0">
                Integration Log #{integrationLog.id}
              </Title>
              <Tag color={getStatusColor(adjustedStatus)} style={{ fontSize: '14px', padding: '4px 12px' }}>
                {adjustedStatus.toUpperCase()}
              </Tag>
            </div>
            
            <div className="flex gap-2">
              <Button 
                type="default"
                icon={<ReloadOutlined />}
                onClick={() => fetchLogDetail()}
                style={{ 
                  fontSize: '14px',
                  fontWeight: '500',
                  height: '36px',
                  borderRadius: '6px'
                }}
              >
                Refresh
              </Button>
              {(adjustedStatus === 'failed' || adjustedStatus === 'error') && (
                <Button 
                  type="primary"
                  icon={<ReloadOutlined />}
                  onClick={handleRetry}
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
                  Retry
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {/* Basic Information */}
            <Card title="Basic Information" className="shadow-sm">
              <Descriptions column={2} bordered size="small">
                <Descriptions.Item label="ID">
                  <Text strong>#{integrationLog.id}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Entity Type">
                  <Tag color="blue">
                    {integrationLog.entity_type.replace('_', ' ').toUpperCase()}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Entity ID">
                  <Text>{integrationLog.entity_id}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Integration Type">
                  <Text strong style={{ textTransform: 'uppercase' }}>
                    {integrationLog.integration_type}
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label="Action">
                  <Tag color="purple">
                    {integrationLog.action.toUpperCase()}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Status">
                  <Tag color={getStatusColor(adjustedStatus)}>
                    {adjustedStatus.toUpperCase()}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Code">
                  <Text strong style={{ color: getStatusColor(adjustedStatus) === 'red' ? '#ff4d4f' : 'inherit' }}>
                    {displayCode}
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label="External ID">
                  <Text>{integrationLog.external_id || '-'}</Text>
                </Descriptions.Item>
              </Descriptions>
            </Card>

            {/* Retry Information */}
            <Card title="Retry Information" className="shadow-sm">
              <Descriptions column={2} bordered size="small">
                <Descriptions.Item label="Retry Count">
                  <Text>{integrationLog.retry_count} / {integrationLog.max_retries}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Next Retry At">
                  <Text>
                    {integrationLog.next_retry_at ? formatDate(integrationLog.next_retry_at) : '-'}
                  </Text>
                </Descriptions.Item>
              </Descriptions>
            </Card>

            {/* Timestamps */}
            <Card title="Timestamps" className="shadow-sm">
              <Descriptions column={2} bordered size="small">
                <Descriptions.Item label="Created At">
                  <Text>{formatDate(integrationLog.created_at)}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Updated At">
                  <Text>{formatDate(integrationLog.updated_at)}</Text>
                </Descriptions.Item>
              </Descriptions>
            </Card>

            {/* Error Message */}
            {integrationLog.error_message && (
              <Card 
                title="Error Message" 
                className="shadow-sm"
                extra={
                  <Button 
                    type="text" 
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={() => copyToClipboard(integrationLog.error_message!)}
                  >
                    Copy
                  </Button>
                }
              >
                <Alert
                  message="Error Details"
                  description={
                    <pre className="whitespace-pre-wrap bg-gray-50 p-3 rounded text-sm overflow-auto max-h-40">
                      {integrationLog.error_message}
                    </pre>
                  }
                  type="error"
                  showIcon
                />
              </Card>
            )}

            {/* Request Payload */}
            <Card 
              title="Request Payload" 
              className="shadow-sm"
              extra={
                <Button 
                  type="text" 
                  size="small"
                  icon={<CopyOutlined />}
                  onClick={() => copyToClipboard(integrationLog.request_payload)}
                >
                  Copy
                </Button>
              }
            >
              <pre className="bg-gray-50 p-4 rounded text-sm overflow-auto max-h-96 whitespace-pre-wrap">
                {formatJson(integrationLog.request_payload)}
              </pre>
            </Card>

            {/* Response Payload */}
            {integrationLog.response_payload && (
              <Card 
                title="Response Payload" 
                className="shadow-sm"
                extra={
                  <Button 
                    type="text" 
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={() => copyToClipboard(integrationLog.response_payload!)}
                  >
                    Copy
                  </Button>
                }
              >
                <pre className="bg-gray-50 p-4 rounded text-sm overflow-auto max-h-96 whitespace-pre-wrap">
                  {formatJson(integrationLog.response_payload)}
                </pre>
              </Card>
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