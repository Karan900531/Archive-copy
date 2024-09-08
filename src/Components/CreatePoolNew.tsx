import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactApexChart from "react-apexcharts";
import { chartData } from "./ChartData";
import { Modal } from "react-bootstrap";

import eth from "../Assets/eth.png";
import bnb from "../Assets/bnb.png";
import tether from "../Assets/tether.png";
import Eightbitchain from "../Assets/8bitchain.png";
import EnableLiquidity from "./EnableLiquidity";
import LiquidityInfoCard from "./LiquidityInfoCard";

export default function CreatePoolNew() {
  const navigate = useNavigate();
  const [tierdrop, setTierOpen] = useState(false);
  const [currency1, setCurrency1] = useState("BNB");
  const [currency2, setCurrency2] = useState("w8Bit");
  const [chainModal, setChainModal] = useState(false);
  const [selectedSlippage, setSelectedSlippage] = useState("0.5%");
  const [showSetting, setShowSetting] = useState(false);
  const [currency1Icon, setCurrency1Icon] = useState(Eightbitchain);
  const [currency2Icon, setCurrency2Icon] = useState(bnb);
  const [isActive, setIsActive] = useState(false);
  const [Pick, setPick] = useState("0.01%");
  const [PickPercentage, setPickPercentage] = useState("0% Pick");

  const [minPrice, setMinPrice] = useState(1.22);
  const [maxPrice, setMaxPrice] = useState(1.22);

  const [Range, setRange] = useState("10%");

  const series = [
    {
      data: chartData,
    },
  ];

  const IncreaseMin = () => {
    // const price=minPrice;
    setMinPrice(minPrice + 1);
  };

  const DecreaseMin = () => {
    setMinPrice(minPrice - 1);
  };

  const IncreaseMax = () => {
    setMaxPrice(minPrice + 1);
  };

  const DecreaseMax = () => {
    setMaxPrice(minPrice - 1);
  };

  const SwapCurrency = () => {
    const temp = currency1;
    setCurrency1(currency2);
    setCurrency2(temp);

    const iconTemp = currency1Icon;
    setCurrency1Icon(currency2Icon);
    setCurrency2Icon(iconTemp);
  };

  const toggleClass = () => {
    setIsActive(!isActive);
  };

  const buttonClass = isActive
    ? "rotate-btn rotate-icon btn rotate col-lg-4"
    : "btn rotate col-lg-4";

  return (
    <div className="mt-3 px-3">
      <div className="d-flex align-items-center justify-content-between my-3">
        <div>
          <button className="back_btn" onClick={() => navigate("/Pool")}>
            <i className="fa fa-angle-left fa-lg"></i>
          </button>
          <label className="head_label">
            {/* Create a new pool
            <i
              className="fa fa-info-circle fa-sm"
              style={{ marginLeft: "10px", color: "rgb(169, 169, 169)" }}
              aria-hidden="true"
            ></i> */}
          </label>
        </div>

        <div>
       

          <button
            className="setting_btn"
            onClick={() => {
              setShowSetting(!showSetting);
            }}
          >
            <label className="mx-2">
              <i className="fa fa-cog" aria-hidden="true"></i>
            </label>
          </button>
          {showSetting ? (
            <div className="pool_setting">
              <h5 className="mx-3" style={{ color: "#fff" }}>
                Advance Setting
              </h5>
              <div className="mt-3 mx-4 slippage_section">
                <button className="btn slipage_btn">
                  <label style={{ fontSize: "12px" }}>Max Slippage</label>
                </button>
                <div className="d-flex slippage_options_section" style={{ padding: "5px 10px" }}>
                  <button
                    style={{ fontSize: "12px", width: "30%" }}
                    onClick={() => {
                      setSelectedSlippage("0.05%");
                    }}
                    className={
                      selectedSlippage == "0.05%"
                        ? "slippage_options slippage_active"
                        : "slippage_options"
                    }
                  >
                    <label>0.05%</label>
                  </button>

                  <button
                    style={{ fontSize: "12px", width: "30%" }}
                    onClick={() => {
                      setSelectedSlippage("0.1%");
                    }}
                    className={
                      selectedSlippage == "0.1%"
                        ? "slippage_options slippage_active"
                        : "slippage_options"
                    }
                  >
                    <label>0.1%</label>
                  </button>

                  <button
                    style={{ fontSize: "12px", width: "30%" }}
                    onClick={() => {
                      setSelectedSlippage("0.5%");
                    }}
                    className={
                      selectedSlippage == "0.5%"
                        ? "slippage_options slippage_active"
                        : "slippage_options"
                    }
                  >
                    <label>0.5%</label>
                  </button>

                  <button
                    style={{ fontSize: "12px", width: "30%" }}
                    onClick={() => {
                      setSelectedSlippage("1%");
                    }}
                    className={
                      selectedSlippage == "1%"
                        ? "slippage_options slippage_active"
                        : "slippage_options"
                    }
                  >
                    <label>1%</label>
                  </button>

                  <div className="slippage_options d-flex">
                    <input
                      onChange={(e) => {
                        setSelectedSlippage(e.target.value + "%");
                      }}
                      type="text"
                      placeholder="Type"
                    />
                    <label>%</label>
                  </div>
                </div>
              </div>

              <div className="d-flex justify-content-between mt-3 mx-4">
                <label>Transaction time limit</label>

                <div className="transaction_input">
                  <input type="text" value="20 mins" />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <EnableLiquidity />

      <Modal
        show={chainModal}
        onHide={() => {
          setChainModal(false);
        }}
        centered
      >
        <div className="modal-section p-3">
          <div className="d-flex justify-content-between">
            <div className="d-flex flex-column">
              <label>
                <h3 style={{ color: "#fff" }}>Select a token</h3>
              </label>

              <label>You can search and select any token by Name, CA, Symbol at ProDex</label>
            </div>

            <div>
              <button
                className="btn"
                onClick={() => {
                  setChainModal(false);
                }}
              >
                <i className="fa fa-times" style={{ color: "#fff" }} aria-hidden="true"></i>
              </button>
            </div>
          </div>
          <div className="modal_search">
            <input type="text" placeholder="search by token name or address" />
            <i className="fa fa-search" aria-hidden="true"></i>
          </div>

          <div className="mt-4 d-flex">
            <span className="chain_select">
              <img src={eth} width={20} />
              ETH
            </span>

            <span className="chain_select">
              <img src={bnb} width={20} />
              BNB
            </span>

            <span className="chain_select">
              <img src={Eightbitchain} width={20} />
              w8Bit
            </span>

            <span className="chain_select">
              <img src={tether} width={20} />
              USDT
            </span>
          </div>

          <div className="mt-3">
            <div className="modal_tabs">
              <button className="btn active_modal_tabs">All</button>

              <button className="btn">Imported</button>
            </div>
          </div>

          <div className="text-center mt-3 imported_tokens">
            <label>No results found.</label>
          </div>
        </div>
      </Modal>
    </div>
  );
}
