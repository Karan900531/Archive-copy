import { useSelector, useDispatch } from "react-redux";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import IpForm from "./Components/IpForms";

import "./App.css";
import Footer from "./Components/Footer";
import Header from "./Components/Header";
// import Tabs from "../../nftstaking-new/src/Components/Tabs";
// import Landing from "../../nftstaking-new/src/Components/Landing";
// import Liquidity from "../../nftstaking-new/src/Components/Liquidity";
// import AddLiquidity from "../../nftstaking-new/src/Components/AddLiquidity";
// import NFT from "../../nftstaking-new/src/Components/NFT";
// import CreatePool from "../../nftstaking-new/src/Components/CreatePool";
// import CreatePool2 from "../../nftstaking-new/src/Components/CreatePool2";
// import Profile from "../../nftstaking-new/src/Components/Profile";
// import CreatePoolNew from "../../nftstaking-new/src/Components/CreatePoolNew";
// import Farm from "../../nftstaking-new/src/Components/Farm";
// import { sidebarstore } from "../../nftstaking-new/src/Components/Action/action";
import Landing from "./Components/Landing";
import Tabs from "./Components/Tabs";
// import Liquidity from "./Components/Liquidity";
import AddLiquidity from "./Components/AddLiquidity";
import Farm from "./Components/Farm";
import NFT from "./Components/NFT";
import CreatePool from "./Components/CreatePool";
import Staking1 from "./Components/StakePool1";
import Staking2 from "./Components/StakePool2";
import Staking3 from "./Components/StakePool3";
import Staking4 from "./Components/StakePoolOld1";
import Staking5 from "./Components/StakePoolOld2";

import Staking1native from "./Components/StakePool1Native";
import Staking2native from "./Components/StakePool2Native";
import Staking3native from "./Components/StakePool3Native";
import CreatePool2 from "./Components/CreatePool2";
import Profile from "./Components/Profile";
import CreatePoolNew from "./Components/CreatePoolNew";
import StakePool from "./Components/StakePool";
import TransactionModal from "./Components/Modal/TransactionModal";
import Liquidity from "./Components/Liquidity";
import SwapPage from "./pages/SwapPage";
import Swap from "./Components/Swap";
// import StakePool from "../../nftstaking-new/src/Components/StakePool";

import { ThemeProvider, createTheme } from "@mui/material/styles";

const darkTheme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#ffba00",
    },
  },
});

function App() {
  const dispatch = useDispatch();

  return (
    <BrowserRouter>
      <ThemeProvider theme={darkTheme}>
        <div className="App">
          <Header />
          <Routes>
              <Route path="/" element={<Landing />} />
     

              <Route path="/swap" element={<SwapPage />} />
              <Route path="/Pool" element={<Liquidity />} />
              <Route path="/Addliquidity" element={<AddLiquidity />} />
              <Route path="/liquidity" element={<Liquidity />} />
              <Route path="/Farm" element={<Farm />} />
              <Route path="/NFT" element={<NFT />} />
              <Route path="/Staking" element={<CreatePool />} />
            <Route path="/Staking/One" element={<Staking1 />} />
            <Route path="/Staking/Two" element={<Staking2 />} />
            <Route path="/Staking/Three" element={<Staking3 />} />
            <Route path="/Staking/Four" element={<Staking4 />} />
            <Route path="/Staking/Five" element={<Staking5 />} />

            <Route path="/Staking/OneNative" element={<Staking1native />} />
            <Route path="/Staking/TwoNative" element={<Staking2native />} />
            <Route path="/Staking/ThreeNative" element={<Staking3native />} />
              <Route path="/lpstaking" element={<IpForm />} />

              <Route path="/Createpool" element={<CreatePool2 />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/add" element={<CreatePoolNew />} />
              <Route path="/StakeCreate" element={<StakePool />} />
            </Routes>
          <Footer />
          <TransactionModal />
        </div>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
