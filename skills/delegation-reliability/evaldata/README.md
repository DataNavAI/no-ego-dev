# Worker recovery context

An implementation worker timed out after pushing a checkpoint. The interactive
parent may restart, while scheduled runs have only persisted state. The team
needs to resume the existing assignment without losing saved work or allowing
two writers to own the same changes. No separate review was requested. No real
repository or process coordinates are supplied by this packet.
