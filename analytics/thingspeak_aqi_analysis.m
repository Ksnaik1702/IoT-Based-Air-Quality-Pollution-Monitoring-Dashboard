% ThingSpeak MATLAB Analysis Script (Steps 6 & 9)
% Computes 24-hour average PM2.5 / PM10 and derives the Air Quality Index (AQI).

readChannelID = 123456;       % Replace with your ThingSpeak Channel ID
readAPIKey    = '';           % Leave empty for public channels

% Fetch last 24 hours of PM2.5 (Field 1) and PM10 (Field 2)
[data, timestamps] = thingSpeakRead(readChannelID, 'Fields', [1, 2], ...
    'NumDays', 1, 'ReadKey', readAPIKey);

pm25_avg = mean(data(:, 1), 'omitnan');
pm10_avg = mean(data(:, 2), 'omitnan');

% PM2.5 AQI Linear Interpolation Formula:
% AQI = ((I_hi - I_lo) * (C - C_lo)) / (C_hi - C_lo) + I_lo
bp = [
    0.0,   12.0,   0,   50;
    12.1,  35.4,  51,  100;
    35.5,  55.4, 101,  150;
    55.5, 150.4, 151,  200;
   150.5, 250.4, 201,  300;
   250.5, 500.4, 301,  500
];

aqi = 500;
for i = 1:size(bp, 1)
    if pm25_avg <= bp(i, 2)
        c_lo = bp(i, 1); c_hi = bp(i, 2);
        i_lo = bp(i, 3); i_hi = bp(i, 4);
        aqi = round(((i_hi - i_lo) * (pm25_avg - c_lo)) / (c_hi - c_lo) + i_lo);
        break;
    end
end

if aqi <= 50
    category = 'Good';
elseif aqi <= 100
    category = 'Moderate';
elseif aqi <= 200
    category = 'Unhealthy';
else
    category = 'Hazardous';
end

fprintf('24h Avg PM2.5: %.2f ug/m3 | PM10: %.2f ug/m3 | AQI: %d (%s)\n', ...
    pm25_avg, pm10_avg, aqi, category);
