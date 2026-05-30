package atom

import "testing"

func TestPlaceholderMetadata(t *testing.T) {
	if ModulePath != "github.com/keepdb/atom" {
		t.Fatalf("unexpected module path: %s", ModulePath)
	}
	if Status != "placeholder" {
		t.Fatalf("unexpected status: %s", Status)
	}
}

func TestCapabilitiesReturnsCopy(t *testing.T) {
	capabilities := Capabilities()
	if len(capabilities) != 5 {
		t.Fatalf("expected 5 capabilities, got %d", len(capabilities))
	}

	capabilities[0] = "mutated"
	if Capabilities()[0] != CapabilityCollapse {
		t.Fatal("Capabilities must return a copy")
	}
}

