# Partial nested ZIP recovery

The original project.zip file is retained unchanged alongside this recovery folder.
Its ZIP central directory is absent or truncated, so ordinary ZIP readers reject it.
The recovery pass scanned sequential local-file records and retained only entries whose uncompressed size and CRC-32 verified.
Verified local entries: 820. Files recovered: 29. Vendor license/NOTICE files kept: 23. Entries skipped as dependency/build cache, environment files, directories or unsafe paths: 790.
First incomplete member: ./node_modules/@babel/types/lib/builders/flow/createFlowUnionType.js.
Original archive size: 4118310 bytes. SHA-256: 188f5fef037693abdf5993a47e4d7d67c025345086e910c345ce19e2026d9d14.
This is a partial recovery, not a full extraction. Do not treat the recovered fragment as an independently runnable application.
