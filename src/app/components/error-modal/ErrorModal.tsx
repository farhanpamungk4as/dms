// components/error-modal/ErrorModal.tsx
import React from 'react';
import { Modal, Alert, Button, Space } from 'antd';
import { ExclamationCircleOutlined, CloseOutlined } from '@ant-design/icons';

interface ErrorModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  errorMessage: string;
  errorDetails?: any;
  showDetails?: boolean;
}

const ErrorModal: React.FC<ErrorModalProps> = ({
  visible,
  onClose,
  title = "Error Occurred",
  errorMessage,
  errorDetails,
  showDetails = false
}) => {
  const [showDetailView, setShowDetailView] = React.useState(false);

  const handleClose = () => {
    setShowDetailView(false);
    onClose();
  };

  const renderErrorDetails = () => {
    if (!errorDetails) return null;

    if (typeof errorDetails === 'string') {
      return <pre className="text-sm bg-gray-100 p-3 rounded overflow-auto max-h-40">{errorDetails}</pre>;
    }

    if (typeof errorDetails === 'object') {
      return (
        <div className="space-y-2">
          {errorDetails.errors && typeof errorDetails.errors === 'object' && (
            <div>
              <h4 className="font-medium text-gray-700 mb-2">Validation Errors:</h4>
              <ul className="list-disc list-inside space-y-1 text-sm">
                {Object.entries(errorDetails.errors).map(([field, message]) => (
                  <li key={field} className="text-red-600">
                    <span className="font-medium">{field}:</span> {Array.isArray(message) ? message[0] : message}
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {errorDetails.error && (
            <div>
              <h4 className="font-medium text-gray-700 mb-2">Error Details:</h4>
              <p className="text-sm text-red-600">{errorDetails.error}</p>
            </div>
          )}
          
          {errorDetails.message && errorDetails.message !== errorDetails.error && (
            <div>
              <h4 className="font-medium text-gray-700 mb-2">Message:</h4>
              <p className="text-sm text-gray-600">{errorDetails.message}</p>
            </div>
          )}

          {showDetails && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-medium text-gray-600">
                Show Raw Response
              </summary>
              <pre className="text-xs bg-gray-100 p-3 rounded mt-2 overflow-auto max-h-40">
                {JSON.stringify(errorDetails, null, 2)}
              </pre>
            </details>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <Modal
      title={
        <div className="flex items-center">
          <ExclamationCircleOutlined className="text-red-500 mr-2 text-lg" />
          <span className="text-red-600 font-semibold">{title}</span>
        </div>
      }
      open={visible}
      onCancel={handleClose}
      centered
      width={600}
      footer={
        <div className="flex justify-between items-center">
          <div>
            {errorDetails && !showDetailView && (
              <Button 
                type="link" 
                size="small"
                onClick={() => setShowDetailView(!showDetailView)}
                className="p-0 h-auto"
              >
                {showDetailView ? 'Hide Details' : 'Show Details'}
              </Button>
            )}
          </div>
          <Space>
            <Button onClick={handleClose} type="primary" danger>
              <CloseOutlined className="mr-1" />
              Close
            </Button>
          </Space>
        </div>
      }
      closeIcon={null}
      maskClosable={false}
    >
      <div className="py-4">
        <Alert
          message={errorMessage}
          type="error"
          showIcon
          className="mb-4"
        />
        
        {(showDetailView || showDetails) && errorDetails && (
          <div className="mt-4 p-4 border border-red-200 rounded-lg bg-red-50">
            <h3 className="font-semibold text-red-700 mb-3">Error Details</h3>
            {renderErrorDetails()}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ErrorModal;