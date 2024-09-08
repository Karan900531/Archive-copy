import React, { useEffect, useState } from 'react';
import ApexCharts from 'react-apexcharts';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref as dataRef, get, child } from 'firebase/database';
import { erc20ABI, useChainId, useContractRead, useContractReads } from 'wagmi';
import { pairABI } from '../utils/abis/pairABI';
import { factoryABI } from '../utils/abis/factoryABI';
import { FACTORY_ADDRESS } from '../utils/address';

interface Trade {
    time: string;
    price: number;
}

interface ILiquidityInfoCardProps {
    token0: string;
    token1: string;
}

const firebaseConfig = {
    apiKey: 'AIzaSyBB58xp4eCEEZQBpl4MxTFy6neYRi3u08E',
    authDomain: 'trade-72ac8.firebaseapp.com',
    databaseURL: 'https://trade-72ac8-default-rtdb.firebaseio.com',
    projectId: 'trade-72ac8',
    storageBucket: 'trade-72ac8.appspot.com',
    messagingSenderId: '551388964718',
    appId: '1:551388964718:web:34cc942c546d24c669837f',
    measurementId: 'G-T79ZTREVMW'
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

const TradeChart: React.FC<ILiquidityInfoCardProps> = ({ token0, token1 }) => {
    const [chartData, setChartData] = useState<{
        series: { name: string; data: { x: string; y: number }[] }[];
    }>({
        series: [{ name: 'Price', data: [] }],
    });
    

    const [previousDayLastTrade, setPreviousDayLastTrade] = useState<Trade | null>(null);
    const [latestTrade, setLatestTrade] = useState<Trade | null>(null);
    const [priceChangePercent, setPriceChangePercent] = useState<string>('');
    const [currentDate, setCurrentDate] = useState<string>('');
    const [token0Symbol, setToken0Symbol] = useState<string>('');
    const [token1Symbol, setToken1Symbol] = useState<string>('');
    const [nativePrice, setNativePrice] = useState<number | null>(null);

    const fetchNativePrice = async () => {
        const nativePriceRef = dataRef(database, "nativePrice");
        const snapshot = await get(nativePriceRef);
        if (snapshot.exists()) {
            console.log("Updated nativePrice:", snapshot.val());
            setNativePrice(snapshot.val().price);
        } else {
            console.log("No nativePrice data available");
        }
    };

    useEffect(() => {
        fetchNativePrice();
    }, []);

    const fetchTradeData = async (pairAddress: string) => {
        try {
            const dbRef = dataRef(database);
            let trades: Trade[] = [];
            let previousDayLastTrade: Trade | null = null;

            if (pairAddress === '0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7') {
                const snapshot = await get(child(dbRef, `nativeTrades`));
                if (snapshot.exists()) {
                    trades = Object.values(snapshot.val()) as Trade[];
                }
            } else if (pairAddress !== '0x0000000000000000000000000000000000000000') {
                const snapshot = await get(child(dbRef, `prices/${pairAddress}`));
                if (snapshot.exists()) {
                    trades = Object.values(snapshot.val()) as Trade[];
                }
            }

            const today = new Date();
            const currentYear = today.getFullYear();
            const currentMonth = today.getMonth();
            const currentDay = today.getDate();

            const previousDayTrades = trades.filter(trade => {
                const tradeDate = new Date(trade.time);
                return tradeDate.getFullYear() === currentYear &&
                    tradeDate.getMonth() === currentMonth &&
                    tradeDate.getDate() === (currentDay - 1);
            });

            if (previousDayTrades.length > 0) {
                previousDayLastTrade = previousDayTrades[previousDayTrades.length - 1];
            }

            const latestTrade = trades.length > 0 ? trades[trades.length - 1] : null;

            return { trades, previousDayLastTrade, latestTrade };

        } catch (error) {
            console.error('Error fetching data:', error);
            return { trades: [], previousDayLastTrade: null, latestTrade: null };
        }
    };

    const chainId = useChainId();

    const { data: pair } = useContractRead({
        abi: factoryABI,
        address: FACTORY_ADDRESS[chainId],
        functionName: 'getPair',
        args: [token0 as any, token1 as any],
    });

    const { data: token0Address } = useContractRead({
        abi: pairABI,
        address: pair as any,
        functionName: 'token0',
    });

    const { data: token1Address } = useContractRead({
        abi: pairABI,
        address: pair as any,
        functionName: 'token1',
    });

    const { data: tokenData } = useContractReads({
        contracts: [
            {
                abi: erc20ABI,
                address: token0Address || (token0 as any),
                functionName: 'symbol',
            },
            {
                abi: erc20ABI,
                address: token1Address || (token1 as any),
                functionName: 'symbol',
            },
        ],
    });

    useEffect(() => {
        if (tokenData) {
            setToken0Symbol(tokenData[0]?.result || token0);
            setToken1Symbol(tokenData[1]?.result || token1);
        }
    }, [tokenData, token0, token1]);

    useEffect(() => {
        const getData = async () => {
            if (!pair) return;
    
            try {
                const { trades, previousDayLastTrade, latestTrade } = await fetchTradeData(pair as string);
    
                const currentDate = new Date();
                const currentYear = currentDate.getFullYear();
                const currentMonth = currentDate.getMonth();
                const currentDay = currentDate.getDate();
                setCurrentDate(currentDate.toLocaleDateString());
    
                // Filter today's trades
                const todayTrades = trades.filter(trade => {
                    const tradeDate = new Date(trade.time);
                    return tradeDate.getFullYear() === currentYear &&
                        tradeDate.getMonth() === currentMonth &&
                        tradeDate.getDate() === currentDay;
                });
    
                setPreviousDayLastTrade(previousDayLastTrade);
                setLatestTrade(latestTrade);
    
                // Calculate price change percent
                if (previousDayLastTrade && latestTrade) {
                    const priceChange = ((latestTrade.price - previousDayLastTrade.price) / previousDayLastTrade.price) * 100;
                    const formattedChange = priceChange.toFixed(2);
                    setPriceChangePercent(formattedChange);
                } else {
                    setPriceChangePercent('');
                }
    
                // Prepare data for the chart
                const formattedData: { x: string; y: number }[] = [];
    
                // Add previous day's last trade at the start
                if (previousDayLastTrade) {
                    formattedData.push({
                        x: new Date(previousDayLastTrade.time).toLocaleTimeString(),
                        y: parseFloat(previousDayLastTrade.price.toFixed(7))
                    });
                }
    
                // Add today's trades in time order
                formattedData.push(...todayTrades.map(trade => ({
                    x: new Date(trade.time).toLocaleTimeString(),
                    y: parseFloat(trade.price.toFixed(7))
                })));
    
                // Set the formatted data to the chart
                setChartData({
                    series: [{ name: 'Price', data: formattedData }]
                });
            } catch (error) {
                console.error('Error fetching trade data:', error);
            }
        };
    
        getData();
        const interval = setInterval(getData, 60000); // Refresh data every minute
    
        return () => clearInterval(interval); // Cleanup interval on unmount
    }, [pair]);

    

    return (
        <div style={{ backgroundColor: 'rgb(28, 28, 28)', padding: 20, marginBottom: 20, paddingLeft: 0, paddingBottom: 0, borderRadius: 10 }}>
            <h3 style={{ marginBottom: 10, marginLeft: 20 }}>
                {token0Symbol} / {token1Symbol} &nbsp; <span style={{ color: '#ffba00' }}>({currentDate})</span>
            </h3>
            {latestTrade && priceChangePercent !== '' && pair === "0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7" && (
                <div style={{ marginLeft: 20, marginBottom: 10 }}>
                    <strong>USD:</strong> {latestTrade.price.toFixed(7)} &nbsp;
                    <span style={{ color: priceChangePercent.startsWith('-') ? '#ff0000' : '#008000' }}>
                        ({priceChangePercent}%)
                    </span>
                </div>
            )}

            {latestTrade && priceChangePercent !== '' && pair !== "0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7" && nativePrice !== null && (
                <div style={{ marginLeft: 20, marginBottom: 10 }}>
                    <strong>USD:</strong> {(parseFloat(latestTrade.price.toFixed(10)) * nativePrice).toFixed(10)} &nbsp;
                    <span style={{ color: priceChangePercent.startsWith('-') ? '#ff0000' : '#008000' }}>
                        ({priceChangePercent}%)
                    </span>
                </div>
            )}

{latestTrade && priceChangePercent === '' && pair !== "0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7" && nativePrice !== null && (
                <div style={{ marginLeft: 20, marginBottom: 10 }}>
                    <strong>USD:</strong> {(parseFloat(latestTrade.price.toFixed(10)) * nativePrice).toFixed(10)} &nbsp;
                    <span style={{ color: priceChangePercent.startsWith('-') ? '#ff0000' : '#008000' }}>
                        (0.00%)
                    </span>
                </div>
            )}

            <ApexCharts
                type="area"
                options={{
                    chart: {
                        id: 'area-chart',
                        toolbar: { show: false },
                        zoom: { enabled: false }
                    },
                    xaxis: {
                        type: 'category',
                        labels: { style: { colors: '#cccccc' } },
                        axisBorder: { show: true, color: '#cccccc' },
                        axisTicks: { show: true, color: '#cccccc' },
                    },
                    yaxis: {
                        labels: { show: true, style: { colors: '#cccccc' } },
                        axisBorder: { color: '#cccccc' },
                        axisTicks: { color: '#cccccc' },
                    },
                    stroke: { curve: 'smooth', width: 1 },
                    fill: { type: 'gradient', gradient: { shade: 'light', shadeIntensity: 0.5, opacityFrom: 0.7, opacityTo: 0.2 } },
                    colors: ['#ffba00'],
                    tooltip: {
                        enabled: true,
                        theme: 'dark',
                        custom: ({ series, seriesIndex, dataPointIndex, w }) => {
                            const dataPoint = w.config.series[seriesIndex].data[dataPointIndex];
                            return `<div style="background: #333; color: #fff; border-radius: 4px;border:none;">
                                <div style="padding:3px 10px;">
                                    <strong>Price:</strong> ${dataPoint.y.toFixed(7)}</div>
                                <div style="background:#000;padding:3px 10px;">
                                    <strong>Time:</strong> ${dataPoint.x}
                                </div>
                            </div>`;
                        },
                        style: {
                            fontSize: '14px',
                            fontFamily: 'Arial, sans-serif'
                        }
                    },
                    markers: {
                        size: 0
                    },
                    dataLabels: { enabled: false },
                    grid: { show: false }
                }}
                series={chartData.series}
                height={300}
            />
        </div>
    );
};

export default TradeChart;
