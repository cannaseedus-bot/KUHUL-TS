# Buffer Management

Typed buffers are driver-owned. The contract communicates: allocation (with type + shape),
upload (typed input), download (typed result), release (idempotent). CPU drivers may execute
directly against host memory (no device upload). Drivers own pooling, chunking, quantization and
streaming strategy; KUHUL receives limits via `capabilities` and results via typed `download` +
`receipt`. StateBridge preserves computational development across batches — drivers never need to
hold the whole computation.