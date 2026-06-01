import { createSchemas } from '@/utils/signSchemas';
import { useEffect } from 'react';
// import { createSchemas } from '../utils/signSchemas';

const CreateSchemas = () => {
  useEffect(() => {
    const run = async () => {
      try {
        const schemaIds = await createSchemas();
        console.log('Schema IDs:', schemaIds);
        alert(`Schema IDs: ${JSON.stringify(schemaIds)}`);
      } catch (error) {
        console.error('Lỗi khi tạo lược đồ:', error);
        alert('Không thể tạo lược đồ. Vui lòng kiểm tra bảng điều khiển để biết thêm chi tiết.');
      }
    };

    run();
  }, []);

  return (
    <div>
      <h1>Đang tạo lược đồ...</h1>
    </div>
  );
};

export default CreateSchemas;