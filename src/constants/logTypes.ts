export interface ILogsData {
  items: Item[];
  next_page_params: null;
}

export interface Item {
  address: Address;
  block_hash: string;
  block_number: number;
  data: string;
  decoded: Decoded;
  index: number;
  smart_contract: Address;
  topics: Array<null | string>;
  tx_hash: string;
}

export interface Address {
  hash: string;
  implementation_name: null;
  is_contract: boolean;
  is_verified: null;
  name: null;
  private_tags: any[];
  public_tags: any[];
  watchlist_names: any[];
  ens_domain_name?: null;
}

export interface Decoded {
  method_call: string;
  method_id: string;
  parameters: Parameter[];
}

export interface Parameter {
  indexed: boolean;
  name: string;
  type: string;
  value: string;
}
