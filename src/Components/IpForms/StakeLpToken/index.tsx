import React, { useEffect, useState,useMemo } from "react";
import "./StakeLpToken.scss";
import { useFormik } from "formik";
import { useAccount, useChainId } from "wagmi";

import { stakeLpToken } from "../../../utils/lpstaking";

interface IStacke {
  onClose: () => void;
  balance: number;
  userInfo: string;
}


const initialValues = { amount: "" };

const StakeLpToken: React.FC<IStacke> = ({ onClose, balance, userInfo }) => {
  const chainId = useChainId();
  const formik = useFormik({
    initialValues,
    onSubmit: (values) => handleSubmit(values),
  });
  const { address } = useAccount();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values: typeof initialValues) => {
    try {
      // deposit?.({
      //   args: [0, parseEther(formik.values.amount.toString())],
      // });
      if (!address) return;

      setLoading(true);
      await stakeLpToken(address, chainId, formik.values.amount.toString());

      onClose();
      window.location.reload();
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };




const items = [
  // { image: ethereum_header, name: "Ethereum", chainId: 1 },
  { opName: "BNB", chainId: 56,lp:'CAKE',pair:'https://bscscan.com/address/0x9CC96215C993f9c8BF89D09B668041f301c5984F',contract:'https://bscscan.com/address/0x3d5c265fc568e141c895523f6ae741b04b32a3c9',add:'https://pancakeswap.finance/v2/add/BNB/0xb7Ae4eA886fAcE39D47a47f46D6AfAbcaAd5AF6E' },
  // { image: bnbImg, name: "BNB Chain Testnet", chainId: 97 },
  // { image: Eightbitchain, name: "8BitChain Testnet", chainId: 3124 },
  { opName: "8bitUSD", chainId: 8088,lp:'8BIT',pair:'https://8bitscan.com/address/0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7',contract:'https://8bitscan.com/address/0xE4F6e35BA744f32Fe235d186cae252599Bbcf136',add:'https://prodex.finance/add?token0=0x0ca45e0779fae177f26f6abf459cf03d9b23d012&token1=0xad418b9a3d3d59cec5bb7737b89cc75dafa198e5' },

];


const currentChain = useMemo(() => {
  return items.find((f) => f.chainId === chainId);
}, [chainId]);


  const handleMaxClick = () => {
    const maxAmount = balance.toString();
    const decimalIndex = maxAmount.indexOf('.');
    if (decimalIndex !== -1) {
      const truncatedAmount = maxAmount.slice(0, decimalIndex + 8);
      formik.setFieldValue("amount", truncatedAmount);
    } else {
      formik.setFieldValue("amount", maxAmount);
    }
  };
  

  return (
    <div className="stakelp-token-wrapper">
      <form onSubmit={formik.handleSubmit}>
        <div className="stakelp-token-head">
          <h1>Stake <span style={{color:'#ffba00'}}>w8Bit</span> LP Tokens</h1>
         
        </div>
        <div className="stakelp-flex-item">
          <p>Your staked</p>
          <h5>{new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(Number(userInfo))}{" "} {currentChain?.lp}-LP</h5>
        </div>
        <div className="staking-box">
        <div className="stake-box">
          <div>
            <p>Stake</p>
           
          </div>
          <div>
         
          <p>
             <i className="fa fa-wallet"></i> :  {new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(balance)}{" "}
             {currentChain?.lp}-LP
            </p>
          </div>
        </div>

        <div className="stake-box">
          <div>
          
            <h5>
              <input
                name="amount"
                type="number"
                placeholder="0.0"
                value={formik.values.amount}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </h5>
          </div>
          <div>
    
          <div className="max-btn" onClick={handleMaxClick}>
                <h6>Max</h6>
              </div>
          </div>
        </div>
        </div>
        <div className="flex-content">
       
        </div>
        <div className="flex-btn">
          <button type="button" onClick={onClose} > <i className="fa fa-close" style={{marginRight:5}}></i>
            Cancel
          </button>
          <button disabled={loading} type="submit"> <i className="fa fa-check" style={{marginRight:5}}></i>
            {loading ? "Deposting..." : "Confirm"}
          </button>
        </div>
      </form>
      <div className="get-PATRICK-text">
        <a target="_blank" href={currentChain?.add}>Get {currentChain?.opName} - w8Bit LP Tokens         <i className="fa fa-external-link" style={{marginLeft:5,fontSize:13}}></i>
</a>
      </div>
    </div>
  );
};

export default StakeLpToken;
