import { w3mConnectors, w3mProvider } from "@web3modal/ethereum";
import { Chain, configureChains, createConfig } from "wagmi";
import { bscTestnet, bsc, mainnet } from "wagmi/chains";

export const walletConnectProjectId = "4af4492230df1c074def2de12bdbbb0a";



const EightBitChainMainnet: Chain = {
  id: 8088,
  name: "8Bit Chain Mainnet",
  network: "eightbitchainmainnet", // Add the network property
  nativeCurrency: { name: "8Bit Chain", symbol: "8Bit", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://rpc.8bitscan.com"] },
    public: { http: ["https://rpc.8bitscan.com"] },
  },
  blockExplorers: {
    default: { name: "8Bit Chain Mainnet", url: "https://8bitscan.com" },
  },
};

const { chains, publicClient, webSocketPublicClient } = configureChains(
  [EightBitChainMainnet, bscTestnet, bsc, mainnet],
  [w3mProvider({ projectId: walletConnectProjectId })]
);

export const config = createConfig({
  autoConnect: true,
  connectors: w3mConnectors({
    chains,
    projectId: walletConnectProjectId,
    version: 2,
  }),
  publicClient,
  webSocketPublicClient,
});

export { chains };
