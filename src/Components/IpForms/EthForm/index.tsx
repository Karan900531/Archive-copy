import React, { useCallback, useEffect, useState } from "react";
import EthIcon from "../../../Assets/icons/eth.png";
import "./EthForm.scss";
import LayoutModule from "../../Modals";
import StakeLpToken from "../StakeLpToken";
import { useWeb3Modal } from "@web3modal/react";
import { erc20ABI, useAccount, useChainId, useNetwork, useSwitchNetwork } from "wagmi";
import Withdraw from "./Withdraw";
import { getBalance, getUserInfo, getUserReward } from "../../../utils/lpstaking";
import { withdraw } from "../../../utils/lpstaking";

const EthForm: React.FC = () => {
  const [active, setIsActive] = useState(false);
  const [userInfo, setUserInfo] = useState("0");
  const [userRewarding, setUserRewarding] = useState("0");

  const [balance, setBalance] = useState(0);
  const chainId = useChainId();
  const { switchNetwork } = useSwitchNetwork();
  const { chain } = useNetwork();
  const { open } = useWeb3Modal();
  const { address } = useAccount();

  const [loading, setLoading] = useState(false);

  const handleWithdraw = async () => {
    try {
      if (!address) return;

      setLoading(true);
      await withdraw(address, chainId, userInfo);

      window.location.reload();
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  const handleGetData = useCallback(async () => {
    if (!address) return;

    try {
      setUserInfo(await getUserInfo(address, chainId));
      setUserRewarding(await getUserReward(address, chainId));

      setBalance(await getBalance(address, chainId));
    } catch (error) {
      console.log(error);
    }
  }, [address, chainId]);

  useEffect(() => {
    handleGetData();
  }, [handleGetData]);

  const handleOpenToggle = () => {
    setIsActive(true);
  };

  const handleCloseToggle = () => {
    setIsActive(false);
  };

  return (
    <div className="eth-form-wrapper">
      <div className="eth-heading">
        <img src={EthIcon} width={100} height={58}></img>
        <h1>ETH / PATRICK</h1>
      </div>
      <div className="flex-content">
        <div>
          <p>Reward Per Block</p>
          {/* <p>Total Liquidity@</p> */}
          <p>Staking period</p>
        </div>
        <div>
          <h5>1 PATRICK</h5>
          {/* <h5>$83.9783</h5> */}
          <h5>14 days</h5>
        </div>
      </div>
      <Withdraw userInfo={userRewarding} />
      <div className="eth-lp-text">
        <p>PATRICK - ETH LP Staked</p>
        <h5>
          {" "}
          {userInfo
            ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(Number(userInfo))
            : 0}
        </h5>
      </div>

      <div className="switch-btn">
        <button disabled={loading || Number(userInfo) === 0} onClick={() => handleWithdraw()}>
          {loading ? "Withdrawing.." : "Withdraw"}
        </button>
      </div>

      <div className="switch-btn">
        {!address ? (
          <button>Connect wallet</button>
        ) : chain?.unsupported ? (
          <button onClick={() => switchNetwork && switchNetwork(chainId)}>
            Switch to BSC Testnet
          </button>
        ) : (
          <button onClick={handleOpenToggle}>Deposit</button>
        )}
      </div>
      {active && (
        <LayoutModule handleToggle={handleOpenToggle} className="layout-module">
          <StakeLpToken onClose={handleCloseToggle} balance={balance} userInfo={userInfo} />
        </LayoutModule>
      )}
    </div>
  );
};

export default EthForm;
