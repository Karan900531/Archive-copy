import React, { useEffect, useState } from 'react';
import * as echarts from 'echarts';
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
    const [chartData, setChartData] = useState<{ labels: string[], prices: number[] }>({ labels: [], prices: [] });
    const [previousDayLastTrade, setPreviousDayLastTrade] = useState<Trade | null>(null);
    const [latestTrade, setLatestTrade] = useState<Trade | null>(null);
    const [priceChangePercent, setPriceChangePercent] = useState<string>('');
    const [currentDate, setCurrentDate] = useState<string>('');
    const [token0Symbol, setToken0Symbol] = useState<string>('');
    const [token1Symbol, setToken1Symbol] = useState<string>('');
    const [selectedRange, setSelectedRange] = useState<string>('all');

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

                let filteredTrades = trades;
                if (selectedRange === '1d') {
                    filteredTrades = trades.filter(trade => {
                        const tradeDate = new Date(trade.time);
                        return tradeDate.getFullYear() === currentYear &&
                            tradeDate.getMonth() === currentMonth &&
                            tradeDate.getDate() === currentDay;
                    });
                } else if (selectedRange === '5d') {
                    const fiveDaysAgo = new Date();
                    fiveDaysAgo.setDate(currentDay - 5);
                    filteredTrades = trades.filter(trade => new Date(trade.time) >= fiveDaysAgo);
                }

                setPreviousDayLastTrade(previousDayLastTrade);
                setLatestTrade(latestTrade);

                if (previousDayLastTrade && latestTrade) {
                    const priceChange = ((latestTrade.price - previousDayLastTrade.price) / previousDayLastTrade.price) * 100;
                    const formattedChange = priceChange.toFixed(2);
                    setPriceChangePercent(formattedChange);
                } else {
                    setPriceChangePercent('');
                }

                const labels = filteredTrades.map(trade => {
                    const tradeDate = new Date(trade.time);
                    if (selectedRange === '1d') {
                        return tradeDate.toLocaleTimeString(); // Show only time
                    } else {
                        return tradeDate.toLocaleString(); // Show both date and time
                    }
                });
                const prices = filteredTrades.map(trade => parseFloat(trade.price.toFixed(7)));

                setChartData({ labels, prices });

            } catch (error) {
                console.error('Error fetching trade data:', error);
            }
        };

        getData();
        const interval = setInterval(getData, 60000); // Refresh data every minute

        return () => clearInterval(interval); // Cleanup interval on unmount
    }, [pair, selectedRange]);

    useEffect(() => {
        const chartContainer = document.getElementById('chart')!;
        const chart = echarts.init(chartContainer);

        const option = {
            tooltip: {
                trigger: 'axis',
                formatter: (params: any) => {
                    const { axisValue, data } = params[0];
                    return `Price: ${data}</br/>Time: ${axisValue}`;
                },
                backgroundColor: 'rgba(0, 0, 0, 0.7)', // Tooltip background color
                borderColor: '#ffba00', // Tooltip border color
                borderWidth: 1, // Tooltip border width
                textStyle: { color: '#ffffff' }, // Text color in tooltip
            },
            grid: {
                top: 20,
                right: 40,
                bottom: 20,
                left: 10,
                containLabel: true
            },
            xAxis: {
                type: 'category',
                data: chartData.labels,
                axisLine: { lineStyle: { color: '#cccccc' } },
                axisLabel: { color: '#cccccc' },
                splitLine: { show: false }  // Remove grid lines on the x-axis
            },
            yAxis: {
                type: 'value',
                axisLine: { lineStyle: { color: '#cccccc' } },
                axisLabel: { color: '#cccccc' },
                splitLine: { show: false }  // Remove grid lines on the x-axis
            },
            series: [
                {
                    name: 'Price',
                    type: 'line',
                    data: chartData.prices,
                    areaStyle: {
                        gradient: {
                            type: 'linear',
                            x: 0,
                            y: 0,
                            x2: 0,
                            y2: 1,
                            colorStops: [
                                { offset: 0, color: 'rgba(0, 0, 0, 0.7)' }, // Start color with 0.7 opacity
                                { offset: 1, color: 'rgba(255, 186, 0, 0)' }  // End color with 0 opacity
                            ]
                        }
                    },
                    lineStyle: {
                        color: '#ffba00'
                    },
                    itemStyle: {
                        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                            { offset: 0, color: 'rgba(255, 186, 0, 1)' }, // Top color (yellow)
                            { offset: 1, color: 'rgba(255, 186, 0, 0.2)' }  // Bottom color (lighter yellow)
                        ])
                    }
                }
            ]
        };

        chart.setOption(option);

        return () => {
            chart.dispose();
        };
    }, [chartData]);

    return (
        <div style={{ backgroundColor: 'rgb(28, 28, 28)', padding: 20, borderRadius: 10 }}>
            <div className='d-flex align-items-center justify-content-between'>
                <h3 style={{ marginBottom: 10 }}>
                    {token0Symbol} / {token1Symbol} &nbsp; 
                </h3>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
                    <button
                        onClick={() => setSelectedRange('1d')}
                        className={`option-button ${selectedRange === '1d' ? 'active-opt' : ''}`}
                    >
                        1D
                    </button>
                    <button
                        onClick={() => setSelectedRange('5d')}
                        className={`option-button ${selectedRange === '5d' ? 'active-opt' : ''}`}
                    >
                        5D
                    </button>
                    <button
                        onClick={() => setSelectedRange('all')}
                        className={`option-button ${selectedRange === 'all' ? 'active-opt' : ''}`}
                    >
                        All Time
                    </button>
                </div>
            </div>
            <div id="chart" style={{ width: '100%', height: 500, padding: 0 }} />
        </div>
    );
};

export default TradeChart;
