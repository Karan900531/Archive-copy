import React, { useState } from "react";
import { useAccount, useChainId } from "wagmi";
import { harvest } from "../../../utils/lpstaking";

const Withdraw = ({ userInfo }: { userInfo: string }) => {
  const chainId = useChainId();
  const { address } = useAccount();
  const [loading, setLoading] = useState(false);

  const handleWithdraw = async () => {
    try {
      if (!address) return;

      setLoading(true);
      await harvest(address, chainId);

      window.location.reload();
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reward-border">
      <div className="reward-text">
        <p><span style={{color:'#ffba00'}}>w8Bit</span> Earned</p>
        <h5>
          {userInfo
            ? new Intl.NumberFormat("en-US", { minimumFractionDigits: 7 }).format(Number(userInfo))
            : 0} w8Bit
        </h5>
      </div>
      <div className="btn">
        <button  onClick={() => handleWithdraw()}>
          <i className="fa fa-tractor" style={{marginRight:6}}></i>{loading ? "Harvesting.." : "Harvest"}
        </button>
      </div>
    </div>
  );
};

export default Withdraw;
