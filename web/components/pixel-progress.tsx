export function PixelProgress() {
  return (
    <div className="w-4/5 mx-auto my-8">
      <div className="h-4 bg-navy-mid overflow-hidden">
        <div
          className="h-full bg-pitch-green"
          style={{
            animation: 'pixel-fill 1.6s steps(8) infinite',
            width: '100%',
            transformOrigin: 'left',
          }}
        />
      </div>
      <p
        className="font-pixel text-[10px] text-amber text-center mt-3"
        style={{ animation: 'blink 1s step-end infinite' }}
      >
        LOADING...
      </p>
      <style>{`
        @keyframes pixel-fill {
          0%   { transform: scaleX(0.125); }
          100% { transform: scaleX(1); }
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }
      `}</style>
    </div>
  )
}
