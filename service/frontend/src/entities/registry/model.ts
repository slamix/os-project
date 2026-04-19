export type RegistryValue = {
  name: string;
  type: string;
  data: string;
};

export type RegistryKeyInfo = {
  root: string;
  path: string;
  subKeys: string[];
  values: RegistryValue[];
};
