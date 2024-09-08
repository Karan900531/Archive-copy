



import React from "react";
import forTrader from "../Assets/for_trader-c52eb30e.png";
import { Link, useNavigate, useLocation } from "react-router-dom";

export default function MidSection() {
  return (
  <div className="front-page">
<div className="grid-front">
<div style={{padding:20}} className="item1">
<div className="head-text">
  <b className="b1">ProDex{""}</b><br/>
Discover the Art of Trading
</div>
<div style={{marginTop:40,textAlign:'center',fontSize:20}}>
ProDEX merges the best of DeFi with the unmatched capabilities of 8Bit Chain, offering a trading experience that’s fast, secure, and exceptionally efficient. It features liquidity addition and farming options, and serves as the exclusive DEX for 8Bit Chain, integrated with its launchpad platform, ProPAD.
</div>
<div style={{display:'flex',justifyContent:'center',gap:20,alignItems:'center',marginTop:40}}>
<Link className="home-btns" to="/swap">

<i className="fa fa-exchange" style={{ marginRight: "10px" }} aria-hidden="true"></i>
Swap Now
</Link>
<Link className="home-btns" to="/farm">

<i className="fa fa-seedling" style={{ marginRight: "10px" }} aria-hidden="true"></i>
Farming
</Link>
</div>
</div>
<div style={{display:'flex',justifyContent:'center',alignItems:'center',height:'100%'}} className="item2">
  <img src={forTrader} style={{width:'90%',marginTop:70}}/>
</div>
</div>
  </div>
  );
}
