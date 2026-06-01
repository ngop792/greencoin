export interface Device {
  id: string;
  name: string;
}

export interface DeviceData {
  fuelPercentRemaining?: number;
  [key: string]: any;
}

export interface DeviceTrips {
  trips: Array<{ averageSpeed: number; [key: string]: any }>;
}

export async function getUserDevices(): Promise<Device[]> {
  // TODO: thay thế bằng gọi API DIMO thực tế
  return [
    {
      id: 'device-1',
      name: 'Thiết bị DIMO mẫu',
    },
  ];
}

export async function getDeviceData(deviceId: string): Promise<DeviceData> {
  // TODO: thay thế bằng gọi API DIMO để lấy dữ liệu thiết bị
  return {
    fuelPercentRemaining: 75,
  };
}

export async function getDeviceTrips(deviceId: string): Promise<DeviceTrips> {
  // TODO: thay thế bằng gọi API DIMO để lấy chuyến đi thiết bị
  return {
    trips: [
      { averageSpeed: 45 },
      { averageSpeed: 70 },
      { averageSpeed: 55 },
    ],
  };
}
