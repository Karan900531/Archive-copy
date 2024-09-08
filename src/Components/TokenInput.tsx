import React, { useState } from "react";
import SelectTokenModal from "./Modal/SelectTokenModal";
import { IToken } from "../constants/types";

interface ITokenInputProps {
  selectedToken: IToken | null;
  value: string;
  setValue: React.Dispatch<React.SetStateAction<string>>;
  setSelectedToken: React.Dispatch<React.SetStateAction<IToken | null>>;
  fromToken?: boolean;
}

const TokenInput: React.FC<ITokenInputProps> = ({
  selectedToken,
  value,
  setValue,
  setSelectedToken,
  fromToken,
}) => {
  const [chainModal, setChainModal] = useState(false);

  return (
    <div className="sp-div1">
      <div className="d-flex justify-content-end pt-2 pr-2" style={{ paddingRight: "12px" }}>
        <div
          className="swap_input_field d-flex align-items-center"
          style={{ color: "rgb(169, 169, 169)" }}
        >
          <i
            className="fa-solid fa-wallet"
            style={{
              color: "rgb(169, 169, 169)",
              marginRight: "10px",
            }}
          ></i>
          {new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(
            selectedToken?.balance || 0
          )}
        </div>
      </div>
      <div
        className="justify-content-between align-items-center"
        style={{
          flexDirection: "row",
          display: "flex",
          marginTop: "10px",
        }}
      >
        <input
          type="number"
          min={0}
          className="currency_input"
          style={{
            fontSize: "20px",
            color: "#fff",
            fontWeight: "500",
            marginLeft: "20px",
            marginTop: "10px",
            backgroundColor: "transparent",
            border: "none",
          }}
          placeholder="0.00"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />

        <div className="d-flex" style={{ marginRight: "10px" }}>
          <div className="rate_section" style={{ color: "rgb(80, 80, 80)", marginTop: "10px" }}>
            {/* ~$250 */}
          </div>
          <button
            className="btn swap_btn2 ml-3"
            onClick={() => {
              setChainModal(true);
            }}
          >
            {/* <img src={currency1Icon} width={25} /> */}
            <label>{selectedToken?.symbol}</label>
            <i className="fa fa-angle-down"></i>
          </button>
        </div>
      </div>
      {fromToken && (
        <div
          className="d-flex align-items-center justify-content-end max-controls gap-1 mt-2"
          style={{ padding: "0 10px" }}
        >
          <button
            onClick={() => {
              const bal = selectedToken?.balance || 0;
              setValue((bal * 0.25).toString());
            }}
          >
            25%
          </button>
          <button
            onClick={() => {
              const bal = selectedToken?.balance || 0;
              setValue((bal * 0.5).toString());
            }}
          >
            50%
          </button>
          <button
            onClick={() => {
              const bal = selectedToken?.balance || 0;
              setValue((bal * 0.75).toString());
            }}
          >
            75%
          </button>
          <button
            onClick={() => {
              const bal = selectedToken?.balance || 0;
              setValue(bal.toString());
            }}
          >
            Max
          </button>
        </div>
      )}
      <SelectTokenModal
        openModal={chainModal}
        setOpenModal={setChainModal}
        selectedToken={selectedToken}
        setSelectedToken={setSelectedToken}
      />
    </div>
  );
};

export default TokenInput;
