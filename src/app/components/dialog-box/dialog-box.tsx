import { Modal, Button } from 'antd';
import { CheckCircleOutlined } from '@ant-design/icons';

interface SuccessModalProps {
  visible: boolean;
  onOk: () => void;
  onCancel?: () => void;
  title?: string;
  message?: string;
  userName?: string;
  buttonText?: string;
  buttonColor?: string;
}

export default function SuccessModal({
  visible,
  onOk,
  onCancel,
  title = "Registration Successful!",
  message = "has been created successfully.",
  userName = "",
  buttonText = "OK",
  buttonColor = "#52c41a"
}: SuccessModalProps) {
  
  const handleOk = () => {
    onOk();
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      onOk();
    }
  };

  return (
    <Modal
      title={null}
      open={visible}
      onOk={handleOk}
      onCancel={handleCancel}
      footer={[
        <Button 
          key="ok" 
          type="primary" 
          onClick={handleOk}
          style={{ 
            backgroundColor: buttonColor,
            borderColor: buttonColor,
            borderRadius: '6px',
            height: '40px',
            paddingLeft: '24px',
            paddingRight: '24px'
          }}
        >
          {buttonText}
        </Button>
      ]}
      centered
      width={400}
      bodyStyle={{
        textAlign: 'center',
        padding: '40px 24px 24px 24px'
      }}
    >
      <div className="flex flex-col items-center">
        <CheckCircleOutlined 
          style={{ 
            fontSize: '64px', 
            color: buttonColor,
            marginBottom: '24px'
          }} 
        />
        <h3 style={{ 
          fontSize: '20px', 
          fontWeight: '600', 
          margin: '0 0 12px 0',
          color: '#262626'
        }}>
          {title}
        </h3>
        <p style={{ 
          fontSize: '14px', 
          color: '#8c8c8c',
          margin: 0,
          lineHeight: '1.5'
        }}>
          {userName && (
            <>
              User <strong>{userName}</strong> {message}
            </>
          )}
          {!userName && message}
        </p>
      </div>
    </Modal>
  );
}