# Native Executables

`HybridComputeBridge` already routes to **binary executable lanes** (`binaryDir`) for
atomizer/mesh/linear_fold/micronaut workers. A native compute driver is the same pattern:
a long-lived worker that stays alive, retains device buffers across successive KUHUL dispatches,
and speaks the driver contract over stdio/socket.

- Keep-alive: do not restart per operation; device resources persist across dispatches.
- Protocol: JSON-line requests (dispatch/capabilities/synchronize) with receipts per execution.
- Failure: report precise failures — never fabricate results; resource exhaustion is a reportable state.