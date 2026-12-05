const { makeMaskedUrl, segmentUrl } = require("./url.service");

const SRC_ACTIONS = {
  hls: { action: "master", type: "manifest" },
  dash: { action: "mpd", type: "manifest" },
  dFile: { action: "dFile", type: "direct-resource" }
};

// KEPT IDENTICAL TO URL_Masker_Server_v4: the mask step ignored its input and always masked
// this fixed source (temporary hardcode). /video/:videoId uses it. To make the video
// resolver's originalUrl/srcType take effect, make sourceToMask return `_requested`.
const FIXED_SOURCE = {
  //originalUrl: "https://saffronandsky.space/pl/H4sIAAAAAAAAAwXB3W6DIBgA0FfiA3W6pDemqK2iRQWVO.ZP6ZTGJTZjffqdA5osKJy1hgUWz_OCAHzsfU1jEHwEOAw_S2RYAVLpdnUjVo9GmFi1iRNYQEGEK9C.8b_oNa8y5X155u.4VEI5_l49hU0lJUM5Kg_RJr1IDdTCPWd790fLoMrMjdEo00Qeg_BrZqNv3ptsQBfc2Bo6644BqBPJ9d3IlczbLsZHtLaU4QKmqu4klTLOuy6Kq_NENOy7TqO8TeoXR9dGob2XG_VzuIMiKpM0sZqUPw1hv12iLtxKpWB73vjp9A8C3SKzCQEAAA--/master.m3u8?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJteS1hdXRoIiwiaWF0IjoxNzk0NTMwMjI4LCJuYmYiOjE3OTQ1MzAyMjgsImV4cCI6MTc5NDU0NDYyOCwiaXBfY2lkciI6IjExOS4xNS4xNTQuMC8yNCJ9.zl016DujabtpA3Dpj3VpLPe_dr5BOersxDSAiAqsADI",
  //originalUrl: "https://vscdn.xyz/stream/IXfgq-1JIC758ZSGx5WKYw/kjhhiuahiuhgihdf/1794575836/74232583/master.m3u8",
  //originalUrl: "https://proxy2.jordanblackwell.bid/playlist/3ncgJYaOP_uTPXwAGeQmC-tLvJsesdWZFw1_gRGvjJdCo4pQA-56cZMtpA0I5QK0GAbPzxW_5PXETOCPbPQxx8P-FTEAyCN1DJU72lXiFiR6qMbPvI3R4gxxayXNS410wNgkgnA_mlAF-hpxdaVsA8VAuJABC6Sx6BiH924It_p06xQmC2B7BbHVfW6NQr9KJZq7gDFHAbUf-9bwcoGxT9V2GD_UW4XcjtuvGWKpVwU9rjyrfXOfYEqscEcfJ-5jSp2ll7mw6EFw-6xSKglziB9sPn7U6-4vQ9UyWEx_fzJZdVRKRusw3IBR2YWsv5vkv4F-2JXcJ6uxdZgkwyYzrExHzjUmyYsXs8AdnIQEO_Oa-ov3gz84kzUK8QclXKVv3wnG_2hqS3qknd6_j1oR-dbxqkNZYGrriRFneKtNFqC2zXzKf8n1KI-DNkrUtWQEN_rn9vrR7Ja3PTa1nTsqHvCf1N3JlAA0IQrJcqwUAzFm-2-k8oiagYbvf9PMPylapvtWDciTFJyn6sA6sI5nIodgnoDPNBafujc4IvMevTKanOdy0Kj5mxNZFtO-jHlAAhpOiQ3-gNjpAAOo5kNZHTkDLpy5nj4tGFQE8iU5Wk4Vkh2D-StHWMIeZx7TeK8CEjjyaz5HqtUTfT2BStolG6u1ByyThyeGCVpm0fwP0GsdrlRX5S7WjftRazqCquDy_F0rlWC4Y4cHpm9ZralN3z8vWmfS2NWWpmAtuI1t4msLADbX7N-BE7Fj4TzCHwA5kT2Udh7lP22mhAENq3-arqo1CyYQQd6i4HNjwGKYgLLfHNXjiiD5nlqlonU3lwC1BoRBiPx3lTF1sZieVcF-LRV1ZGnkeLOhVl-QEb-OGz2V7rbhNPYGW9vRnP2pdBxEyx1r3oGvMrNXyy2D7uDWdgmyH2PNI0weAO1D3InNWBGu3rTcQL1SolYW1iT7tL08fMx1R4QmkQ-cJSmT7a44Xd6QW4bHADv64kqcU-I.m3u8?e=1797552000&s=jiRVYUAAOH1TOBtom6MuZhGwNU2gdNjjwKR18097dlo",
  //originalUrl: "https://2vcdn.skin/stream/ZXIUX1OOy7nAVXEf3Kt_Tg/kjhhiuahiuhgihdf/1794580652/74232583/master.m3u8",
  //originalUrl: "https://pub-41b503e2bc054bbe96fa593c298c62cc.r2.dev/Flixmet.com-Ramayana.2026.1080p.HDTC.Hindi-LiNE.x264.mkv",
  //originalUrl: "https://kutti.flixcha.top/Natok/FLIXCHA.COM_bachelor_point_EP-132_720p.mp4",
  //originalUrl: "https://tmbstream.tmb1.workers.dev/v/1794560918-7e080ad9845b618c3b3dac6485d4f32a34bb5497b7805cf4ba64aad95137ac37/x09y9gnpkblp/master.m3u8",
  //originalUrl: "https://3414b59a6ef267f7b80b4542b09d6071.r2.cloudflarestorage.com/gdxfiles/2026/CineDoze.TV-Thamma%20%282025%29%20MLSBD.CO-Dual%20Audio%20%5BBengali%20ORG-Hindi%5D%20Amazon%201080p.mkv?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=9f50bc2c9df06b34ff0fc0d980d548f6/20261112/auto/s3/aws4_request&X-Amz-Date=20261112T185048Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host&x-id=GetObject&X-Amz-Signature=36d432d8bd7135a9503cf8ebc75aba7d2dbc5eca846aa08426bfc90c7e550cd0",
  //originalUrl: "https://t1.so279tk.cc/file/1794545446/hfFftuosz3yJMbOZRFQRzKiFJIPdywiohbXJt7inKiY/bda4a1c1-2c9b-4929-b350-3d8d59eda720/master.m3u8",
  //originalUrl: "https://cdndirector.dailymotion.com/cdn/manifest/video/xbszg1y.m3u8?sec=OSS1wtkbEci628k8WZZGBFGrWF5hUHvfbHBG5PQCrVxi__Qf9g0rCMzdEn6rSxxqbketU3tBOgimF6paYOL_ayZMI7LOkE7tRPCLQ1XGyls",
  //originalUrl: "https://bdix.myflix.nl/nas/Movies/Indian-Hindi/2026/Daayra%20%5B2026%5D/Daayra.2026_1080p_MYFLIX.mp4",
  //originalUrl: "https://ev-h-ph.ypncdn.com/hls/c6251/videos/202605/26/50181245/720P_4000K_50181245.mp4/master.m3u8?validfrom=1796418183&validto=1796425383&hdl=-1&hash=%2BtrUGShT6uz1ZvFnsQHV%2Bvzwgxw%3D",
  //originalUrl: "https://video-nss-b.xhcdn.com/5PHAXYotTuqUihbWEjWhbQ==,1796439600/media=hls4/multi=256x144:144p:,426x240:240p:,854x480:480p:,1280x720:720p.7700b:,1920x1080:1080p.7700b:/030/772/571/_TPL_.av1.mp4.m3u8",
  originalUrl: "https://video-nss-b.xhcdn.com/h3uHFGDrgDQOjuwydVgDFw==,1796439600/media=hls4/multi=256x144:144p:,426x240:240p:,854x480:480p:,1280x720:720p:,1920x1080:1080p:,3840x2160:2160p.7700b:/030/520/313/_TPL_.av1.mp4.m3u8",
  srcType: "hls"   // "hls" for m3u8, "dFile" for direct mp4/mkv
};

function sourceToMask(_requested) {
  return FIXED_SOURCE;
}

// Pure version of the old maskMaster controller. Throws Error(message) for every case
// where the old endpoint answered HTTP 400 {success:false,message}.
function createMask({ originalUrl, srcType }) {
  if (typeof originalUrl !== "string" || !originalUrl.trim()) {
    throw new Error("originalUrl is required");
  }
  if (typeof srcType !== "string" || !SRC_ACTIONS[srcType]) {
    throw new Error("srcType must be hls, dash, or dFile");
  }
  const url = originalUrl.trim();
  const { action, type } = SRC_ACTIONS[srcType];
  const maskedUrl = srcType === "dFile"
    ? segmentUrl(url, action)
    : makeMaskedUrl(url, action);
  const identifier = maskedUrl.match(/\/([^/?]+)\/(?:master|mpd|dFile)(?:[?#]|$)/)?.[1] ||
    maskedUrl.match(/\/([^/?]+)\/dFile(?:[?#]|$)/)?.[1] || null;
  return { maskedUrl, identifier, srcType, type };
}

module.exports = { createMask, sourceToMask };
