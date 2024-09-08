import { EthereumClient } from "@web3modal/ethereum";
import { Web3Modal } from "@web3modal/react";
import * as React from "react";
import * as ReactDOM from "react-dom/client";
import { WagmiConfig } from "wagmi";
import { Provider } from "react-redux";
import "./index.css";
import 'chartjs-plugin-annotation';
import { QueryClient, QueryClientProvider, useQuery } from "react-query";

const queryClient = new QueryClient();
import App from "./App";
import { chains, config, walletConnectProjectId } from "./wagmi";
import store from "./Components/Store/store";

const ethereumClient = new EthereumClient(config, chains);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <WagmiConfig config={config}>
        <Provider store={store}>
          <App />
          <Web3Modal
            projectId={walletConnectProjectId}
            ethereumClient={ethereumClient}
            themeVariables={{
              "--w3m-accent-color": "#ffba00",
              "--w3m-background-color": "#ffba00",
              "--w3m-z-index": "10000",
              "--w3m-button-border-radius": "20px",
            }}
          />
        </Provider>
      </WagmiConfig>
    </QueryClientProvider>
  </React.StrictMode>
);
