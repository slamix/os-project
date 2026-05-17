export type NetworkAdapterInfo = {
  name: string;
  hardwareAddr: string;
  addresses: string[];
  flags: string;
};

export type PingResult = {
  host: string;
  success: boolean;
  output: string;
  duration: string;
};

export type DNSLookupResult = {
  host: string;
  addresses: string[];
};

export type TCPCheckResult = {
  host: string;
  port: number;
  open: boolean;
  duration: string;
  error?: string;
};
